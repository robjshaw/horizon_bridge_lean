import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { logger } from '../../logger';
import { configManager } from '../../config/manager';
import { ThemeCompiler } from '../../core/compiler';
import { BuildOptions } from '../../types/component';

export class BuildCommand {
  static create(): Command {
    return new Command('build')
      .description('Build JSX components to Shopify theme files')
      .option('-w, --watch', 'Watch for file changes and rebuild')
      .option('-m, --minify', 'Minify output files')
      .option('--source-maps', 'Generate source maps')
      .option('-o, --output <dir>', 'Output directory (overrides config)')
      .option('-s, --src <dir>', 'Source directory (overrides config)')
      .action(async (options) => {
        await BuildCommand.execute(options);
      });
  }

  static async execute(options: any): Promise<void> {
    try {
      logger.info(chalk.blue('🔨 Building Shopify theme...'));

      // Load configuration
      const config = await configManager.loadConfig();
      if (!config) {
        logger.error('No configuration found. Run "hzb config --interactive" to set up.');
        process.exit(1);
      }

      // Prepare build options
      const buildOptions: BuildOptions = {
        srcDir: options.src || config.build.srcDir,
        outputDir: options.output || config.build.outputDir,
        assetsDir: config.build.assetsDir,
        minify: options.minify || false,
        sourceMaps: options.sourceMaps || false,
        watch: options.watch || false,
        verbose: process.env.LOG_LEVEL === 'debug',
      };

      // Validate paths
      await this.validatePaths(buildOptions);

      // Initialize compiler
      const compiler = new ThemeCompiler();

      if (options.watch) {
        // Watch mode
        await compiler.watch(buildOptions);
      } else {
        // Single build
        const spinner = ora('Compiling components...').start();
        
        try {
          const result = await compiler.compile(buildOptions);
          
          spinner.succeed('Compilation complete!');
          
          // Report results
          this.reportResults(result, buildOptions);
          
        } catch (error) {
          spinner.fail('Compilation failed');
          throw error;
        }
      }

    } catch (error) {
      logger.error('Build failed:', error);
      process.exit(1);
    }
  }

  /**
   * Validate build paths
   */
  private static async validatePaths(options: BuildOptions): Promise<void> {
    const fs = await import('fs-extra');
    
    // Check source directory exists
    if (!await fs.pathExists(options.srcDir)) {
      throw new Error(`Source directory does not exist: ${options.srcDir}`);
    }

    // Ensure output directory exists
    await fs.ensureDir(options.outputDir);

    logger.debug(`Source: ${options.srcDir}`);
    logger.debug(`Output: ${options.outputDir}`);
  }

  /**
   * Report compilation results
   */
  private static reportResults(result: any, options: BuildOptions): void {
    logger.info(chalk.green('✅ Build completed successfully!'));
    logger.info('');

    // Summary
    logger.info(chalk.cyan('📊 Build Summary:'));
    logger.info(`  Output directory: ${options.outputDir}`);
    
    if (result.assets && result.assets.length > 0) {
      logger.info(`  Assets processed: ${result.assets.length}`);
    }

    if (result.errors && result.errors.length > 0) {
      logger.warn(`  Errors: ${result.errors.length}`);
      result.errors.forEach((error: any) => {
        logger.error(`    ${error.file}: ${error.message}`);
      });
    }

    if (result.warnings && result.warnings.length > 0) {
      logger.warn(`  Warnings: ${result.warnings.length}`);
      result.warnings.forEach((warning: string) => {
        logger.warn(`    ${warning}`);
      });
    }

    logger.info('');
    logger.info(chalk.yellow('Next steps:'));
    logger.info('  hzb deploy   # Deploy to Shopify');
    logger.info('  hzb dev      # Start development server');
  }
}