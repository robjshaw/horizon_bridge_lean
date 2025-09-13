import fs from 'fs-extra';
import path from 'path';
import { logger } from '../../logger';
import { ParsedComponent, CompilationResult, BuildOptions, CompilerContext, AssetFile } from '../../types/component';
import { ComponentAnalyzer } from '../parser/component-analyzer';
import { LiquidGenerator } from './liquid-generator';
import { SchemaGenerator } from './schema-generator';
import { configManager } from '../../config/manager';

export class ThemeCompiler {
  private analyzer: ComponentAnalyzer;
  private liquidGenerator: LiquidGenerator;
  private schemaGenerator: SchemaGenerator;

  constructor() {
    this.analyzer = new ComponentAnalyzer();
    this.liquidGenerator = new LiquidGenerator();
    this.schemaGenerator = new SchemaGenerator();
  }

  /**
   * Main compilation entry point
   */
  async compile(options: BuildOptions): Promise<CompilationResult> {
    logger.info('🔨 Starting theme compilation...');
    
    try {
      // Load configuration
      const config = await configManager.loadConfig();
      if (!config) {
        throw new Error('No configuration found. Run "hzb config --interactive" to set up.');
      }

      // Create compiler context
      const context: CompilerContext = {
        config,
        options,
        logger,
        components: new Map(),
        assets: new Map(),
      };

      // Step 1: Analyze all components
      const components = await this.analyzer.analyzeProject(options);
      
      if (components.length === 0) {
        logger.warn('No components found to compile');
        return {
          success: true,
          componentsProcessed: 0,
          liquidTemplate: '',
          schemaJson: '{}',
          assets: [],
          errors: [],
          warnings: ['No components found'],
        };
      }

      // Store components in context
      components.forEach(comp => context.components.set(comp.name, comp));

      // Step 2: Compile each component
      const compilationResults = await this.compileComponents(components, context);

      // Step 3: Process assets
      await this.processAssets(context);

      // Step 4: Write output files
      await this.writeOutput(compilationResults, context);

      logger.info(`✅ Compilation complete! Generated ${compilationResults.length} components`);

      return {
        success: true,
        componentsProcessed: compilationResults.length,
        liquidTemplate: '',
        schemaJson: '{}',
        assets: Array.from(context.assets.values()),
        errors: [],
        warnings: [],
      };

    } catch (error) {
      logger.error('Compilation failed:', error);
      throw error;
    }
  }

  /**
   * Compile all components
   */
  private async compileComponents(components: ParsedComponent[], context: CompilerContext): Promise<CompilationResult[]> {
    const results: CompilationResult[] = [];

    for (const component of components) {
      try {
        logger.debug(`Compiling component: ${component.name}`);
        
        const result = await this.compileComponent(component, context);
        results.push(result);

      } catch (error) {
        logger.error(`Failed to compile ${component.name}:`, error);
        results.push({
          success: false,
          componentsProcessed: 0,
          liquidTemplate: '',
          schemaJson: '{}',
          assets: [],
          errors: [error instanceof Error ? error.message : 'Unknown compilation error'],
          warnings: [],
        });
      }
    }

    return results;
  }

  /**
   * Compile a single component
   */
  private async compileComponent(component: ParsedComponent, context: CompilerContext): Promise<CompilationResult> {
    const errors: any[] = [];
    const warnings: string[] = [];

    try {
      // Generate Liquid template
      const liquidTemplate = this.liquidGenerator.generateLiquidTemplate(component);

      // Generate JSON schema
      const schemaJson = this.schemaGenerator.generateSchema(component);

      // Extract any assets referenced in the component
      const assets = await this.extractComponentAssets(component, context);

      return {
        success: true,
        componentsProcessed: 1,
        liquidTemplate,
        schemaJson,
        assets,
        errors: [],
        warnings,
      };

    } catch (error) {
      errors.push({
        type: 'transform',
        message: error instanceof Error ? error.message : 'Unknown error',
        file: component.filePath,
      });

      return {
        success: false,
        componentsProcessed: 0,
        liquidTemplate: '',
        schemaJson: '{}',
        assets: [],
        errors: [errors[0]?.message || 'Unknown error'],
        warnings,
      };
    }
  }

  /**
   * Extract assets referenced by a component
   */
  private async extractComponentAssets(component: ParsedComponent, context: CompilerContext): Promise<AssetFile[]> {
    const assets: AssetFile[] = [];

    // Look for CSS imports in the component
    const cssImports = component.imports.filter(imp => 
      imp.endsWith('.css') || imp.endsWith('.scss') || imp.endsWith('.sass')
    );

    for (const cssImport of cssImports) {
      try {
        const assetPath = path.resolve(path.dirname(component.filePath), cssImport);
        
        if (await fs.pathExists(assetPath)) {
          const content = await fs.readFile(assetPath, 'utf-8');
          const asset: AssetFile = {
            path: path.relative(context.options.srcDir, assetPath),
            content,
            type: 'css',
          };
          
          assets.push(asset);
          context.assets.set(asset.path, asset);
        }
      } catch (error) {
        logger.warn(`Failed to load asset ${cssImport} for ${component.name}`);
      }
    }

    return assets;
  }

  /**
   * Process and copy assets
   */
  private async processAssets(context: CompilerContext): Promise<void> {
    const { options } = context;
    
    if (options.assetsDir) {
      const assetsSourceDir = path.resolve(options.srcDir, '..', options.assetsDir);
      
      if (await fs.pathExists(assetsSourceDir)) {
        logger.debug(`Processing assets from ${assetsSourceDir}`);
        
        // Copy all assets to output directory
        const outputAssetsDir = path.join(options.outputDir, 'assets');
        await fs.ensureDir(outputAssetsDir);
        await fs.copy(assetsSourceDir, outputAssetsDir);
        
        logger.debug(`Assets copied to ${outputAssetsDir}`);
      }
    }
  }

  /**
   * Write compilation output to files
   */
  private async writeOutput(results: CompilationResult[], context: CompilerContext): Promise<void> {
    const { options } = context;
    
    // Ensure output directory exists
    await fs.ensureDir(options.outputDir);

    // Create Shopify theme directory structure
    const sectionsDir = path.join(options.outputDir, 'sections');
    const snippetsDir = path.join(options.outputDir, 'snippets');
    const blocksDir = path.join(options.outputDir, 'blocks');
    
    await fs.ensureDir(sectionsDir);
    await fs.ensureDir(snippetsDir);
    await fs.ensureDir(blocksDir);

    // Write each component's output
    for (const [componentName, component] of context.components) {
      const result = results.find(r => r.liquidTemplate.includes(componentName));
      if (!result) continue;

      const category = component.schema?.category || 'snippet';
      const fileName = this.generateFileName(component.name, category);

      let outputDir: string;
      switch (category) {
        case 'section':
          outputDir = sectionsDir;
          break;
        case 'block':
          outputDir = blocksDir;
          break;
        default:
          outputDir = snippetsDir;
          break;
      }

      // Write Liquid template
      const liquidPath = path.join(outputDir, `${fileName}.liquid`);
      await fs.writeFile(liquidPath, result.liquidTemplate);
      
      logger.debug(`Generated ${liquidPath}`);

      // Write schema for sections (embedded in liquid for sections, separate for blocks)
      if (category === 'block') {
        const schemaPath = path.join(outputDir, `${fileName}.json`);
        await fs.writeFile(schemaPath, result.schemaJson);
        logger.debug(`Generated ${schemaPath}`);
      }
    }

    // Generate theme-level configuration
    await this.generateThemeConfig(context);
  }

  /**
   * Generate theme-level configuration files
   */
  private async generateThemeConfig(context: CompilerContext): Promise<void> {
    const components = Array.from(context.components.values());
    
    // Generate config/settings_schema.json for theme settings
    const themeSchema = {
      name: 'theme_info',
      theme_name: 'Horizon Bridge Theme',
      theme_version: '1.0.0',
      theme_author: 'Horizon Bridge',
      theme_documentation_url: '',
      theme_support_url: '',
    };

    const configDir = path.join(context.options.outputDir, 'config');
    await fs.ensureDir(configDir);
    
    const schemaPath = path.join(configDir, 'settings_schema.json');
    await fs.writeFile(schemaPath, JSON.stringify([themeSchema], null, 2));

    // Generate templates if needed
    await this.generateTemplates(components, context);

    logger.debug('Theme configuration generated');
  }

  /**
   * Generate Shopify template files
   */
  private async generateTemplates(components: ParsedComponent[], context: CompilerContext): Promise<void> {
    const templatesDir = path.join(context.options.outputDir, 'templates');
    await fs.ensureDir(templatesDir);

    // Generate basic index template
    const indexTemplate = `<!doctype html>
<html>
<head>
  <title>{{ page_title }}</title>
  {{ content_for_header }}
</head>
<body>
  {{ content_for_layout }}
</body>
</html>`;

    await fs.writeFile(path.join(templatesDir, 'index.liquid'), indexTemplate);

    // Generate product template if we have product-related components
    const productComponents = components.filter(comp => 
      comp.name.toLowerCase().includes('product') || 
      comp.schema?.category === 'section'
    );

    if (productComponents.length > 0) {
      const productTemplate = `{% layout 'theme' %}

<div class="product-page">
  ${productComponents.map(comp => `{% section '${this.generateFileName(comp.name, 'section')}' %}`).join('\n  ')}
</div>`;

      await fs.writeFile(path.join(templatesDir, 'product.liquid'), productTemplate);
    }
  }

  /**
   * Generate appropriate file name for component
   */
  private generateFileName(componentName: string, category: string): string {
    return componentName
      .replace(/([A-Z])/g, '-$1')
      .toLowerCase()
      .replace(/^-/, '');
  }

  /**
   * Watch for file changes and recompile
   */
  async watch(options: BuildOptions): Promise<void> {
    logger.info('👀 Watching for file changes...');
    
    // This will be implemented in Phase 3 (Development Server)
    logger.info('File watching will be implemented in Phase 3');
  }
}