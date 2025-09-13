import { glob } from 'glob';
import path from 'path';
import { logger } from '../../logger';
import { ParsedComponent, BuildOptions } from '../../types/component';
import { JSXParser } from './jsx-parser';

export class ComponentAnalyzer {
  private parser: JSXParser;

  constructor() {
    this.parser = new JSXParser();
  }

  /**
   * Discover and analyze all components in the source directory
   */
  async analyzeProject(options: BuildOptions): Promise<ParsedComponent[]> {
    logger.info('🔍 Analyzing project components...');
    
    const { srcDir } = options;
    
    // Find all JSX/TSX files in the project
    const componentFiles = await this.findComponentFiles(srcDir);
    
    if (componentFiles.length === 0) {
      logger.warn(`No component files found in ${srcDir}`);
      return [];
    }

    logger.info(`Found ${componentFiles.length} component files`);
    
    // Parse all components
    const components = await this.parser.parseComponents(componentFiles);
    
    logger.info(`Successfully parsed ${components.length} components`);
    
    // Validate and enrich component data
    const validatedComponents = await this.validateComponents(components);
    
    return validatedComponents;
  }

  /**
   * Find all component files in the source directory
   */
  private async findComponentFiles(srcDir: string): Promise<string[]> {
    const patterns = [
      path.join(srcDir, '**/*.jsx'),
      path.join(srcDir, '**/*.tsx'),
      path.join(srcDir, 'components/**/*.js'),
      path.join(srcDir, 'sections/**/*.js'),
      path.join(srcDir, 'blocks/**/*.js'),
    ];

    const files: string[] = [];
    
    for (const pattern of patterns) {
      try {
        const matches = await glob(pattern, {
          ignore: [
            '**/node_modules/**',
            '**/dist/**',
            '**/build/**',
            '**/*.test.*',
            '**/*.spec.*',
          ],
        });
        files.push(...matches);
      } catch (error) {
        logger.debug(`No files found for pattern ${pattern}`);
      }
    }

    // Remove duplicates and return absolute paths
    return [...new Set(files)].map(file => path.resolve(file));
  }

  /**
   * Validate and enrich component data
   */
  private async validateComponents(components: ParsedComponent[]): Promise<ParsedComponent[]> {
    const validatedComponents: ParsedComponent[] = [];

    for (const component of components) {
      try {
        const validated = await this.validateComponent(component);
        if (validated) {
          validatedComponents.push(validated);
        }
      } catch (error) {
        logger.error(`Validation failed for component ${component.name}: ${error}`);
      }
    }

    return validatedComponents;
  }

  /**
   * Validate a single component
   */
  private async validateComponent(component: ParsedComponent): Promise<ParsedComponent | null> {
    const errors: string[] = [];

    // Validate component name
    if (!component.name || component.name.trim() === '') {
      errors.push('Component must have a name');
    }

    // Validate schema if present
    if (component.schema) {
      const schemaErrors = this.validateSchema(component.schema);
      errors.push(...schemaErrors);
    }

    // Validate props
    if (component.props && component.props.length > 0) {
      component.props.forEach((prop, index) => {
        if (!prop.name || prop.name.trim() === '') {
          errors.push(`Prop at index ${index} must have a name`);
        }
      });
    }

    if (errors.length > 0) {
      logger.error(`Component ${component.name} validation failed:`, errors);
      return null;
    }

    // Enrich component with defaults
    return this.enrichComponent(component);
  }

  /**
   * Validate component schema
   */
  private validateSchema(schema: any): string[] {
    const errors: string[] = [];

    if (!schema.name) {
      errors.push('Schema must have a name');
    }

    if (!schema.category || !['section', 'block', 'snippet'].includes(schema.category)) {
      errors.push('Schema must have a valid category (section, block, or snippet)');
    }

    if (schema.settings && Array.isArray(schema.settings)) {
      schema.settings.forEach((setting: any, index: number) => {
        if (!setting.id) {
          errors.push(`Setting at index ${index} must have an id`);
        }
        if (!setting.type) {
          errors.push(`Setting at index ${index} must have a type`);
        }
        if (!setting.label) {
          errors.push(`Setting at index ${index} must have a label`);
        }
      });
    }

    return errors;
  }

  /**
   * Enrich component with default values and computed properties
   */
  private enrichComponent(component: ParsedComponent): ParsedComponent {
    // Set default schema if not present
    if (!component.schema) {
      component.schema = {
        name: component.name,
        category: this.inferCategory(component.filePath),
      };
    }

    // Ensure schema has required fields
    if (!component.schema.name) {
      component.schema.name = component.name;
    }

    if (!component.schema.category) {
      component.schema.category = this.inferCategory(component.filePath);
    }

    // Generate settings from props if not explicitly defined
    if (!component.schema.settings && component.props.length > 0) {
      component.schema.settings = this.generateSettingsFromProps(component.props);
    }

    return component;
  }

  /**
   * Infer component category from file path
   */
  private inferCategory(filePath: string): 'section' | 'block' | 'snippet' {
    const normalizedPath = path.normalize(filePath).toLowerCase();
    
    if (normalizedPath.includes('/sections/') || normalizedPath.includes('\\sections\\')) {
      return 'section';
    } else if (normalizedPath.includes('/blocks/') || normalizedPath.includes('\\blocks\\')) {
      return 'block';
    } else {
      return 'snippet';
    }
  }

  /**
   * Generate Shopify settings from component props
   */
  private generateSettingsFromProps(props: any[]): any[] {
    return props.map(prop => ({
      id: prop.name,
      type: this.mapPropTypeToShopifyType(prop.type),
      label: this.humanizeString(prop.name),
      default: prop.defaultValue,
      info: prop.description,
    }));
  }

  /**
   * Map TypeScript/React prop types to Shopify setting types
   */
  private mapPropTypeToShopifyType(propType: string): string {
    const typeMap: Record<string, string> = {
      'string': 'text',
      'number': 'number',
      'boolean': 'checkbox',
      'Date': 'text',
      'any': 'text',
    };

    return typeMap[propType] || 'text';
  }

  /**
   * Convert camelCase to human readable string
   */
  private humanizeString(str: string): string {
    return str
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
  }

  /**
   * Get component by name
   */
  findComponentByName(components: ParsedComponent[], name: string): ParsedComponent | undefined {
    return components.find(comp => comp.name === name || comp.exportedName === name);
  }

  /**
   * Get components by category
   */
  getComponentsByCategory(components: ParsedComponent[], category: 'section' | 'block' | 'snippet'): ParsedComponent[] {
    return components.filter(comp => comp.schema?.category === category);
  }

  /**
   * Analyze component dependencies
   */
  analyzeDependencies(components: ParsedComponent[]): Map<string, string[]> {
    const dependencies = new Map<string, string[]>();

    components.forEach(component => {
      const deps: string[] = [];
      
      // Find internal component dependencies from imports
      component.imports.forEach(importPath => {
        if (importPath.startsWith('./') || importPath.startsWith('../')) {
          const depComponent = components.find(comp => 
            comp.filePath.includes(importPath.replace(/^\.\.?\//, ''))
          );
          if (depComponent) {
            deps.push(depComponent.name);
          }
        }
      });

      dependencies.set(component.name, deps);
    });

    return dependencies;
  }
}