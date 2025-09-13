import { Command } from 'commander';
import { ConfigManager } from '../../config/manager';
import { ThemeCompiler } from '../../core/compiler';
import { logger } from '../../logger';
import chalk from 'chalk';
import path from 'path';
import fs from 'fs-extra';
import { exec, spawn } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export interface DeployOptions {
  src?: string;
  output?: string;
  theme?: string;
  store?: string;
  environment?: string;
  backup?: boolean;
  watch?: boolean;
  verbose?: boolean;
}

export class DeployCommand {
  static register(program: Command): void {
    program
      .command('deploy')
      .description('Deploy theme to Shopify')
      .option('-s, --src <dir>', 'source directory')
      .option('-o, --output <dir>', 'output directory')
      .option('-t, --theme <theme>', 'theme ID or name')
      .option('--store <store>', 'Shopify store domain')
      .option('-e, --environment <env>', 'deployment environment (development, staging, production)', 'development')
      .option('--no-backup', 'skip theme backup before deployment')
      .option('-w, --watch', 'watch for changes and deploy automatically')
      .option('--no-build', 'skip build step (deploy existing output)')
      .option('-v, --verbose', 'verbose logging')
      .action((options) => DeployCommand.execute(options));
  }

  static async execute(options: any): Promise<void> {
    try {
      // Set log level
      if (options.verbose) {
        logger.level = 'debug';
      }

      logger.info(chalk.blue('🚀 Starting Shopify theme deployment...'));

      // Load configuration
      const configManager = new ConfigManager();
      const config = await configManager.loadConfig();
      
      if (!config) {
        throw new Error('Failed to load configuration. Please run "hzb config" first.');
      }

      // Resolve directories
      const srcDir = path.resolve(options.src || config.build.srcDir);
      const outputDir = path.resolve(options.output || config.build.outputDir);

      // Validate source directory
      if (!await fs.pathExists(srcDir)) {
        throw new Error(`Source directory does not exist: ${srcDir}`);
      }

      // Check if Shopify CLI is available
      await DeployCommand.checkShopifyCLI();

      // Build theme if not skipped
      if (options.build !== false) {
        logger.info(chalk.yellow('📦 Building theme...'));
        const compiler = new ThemeCompiler();
        const result = await compiler.compile({
          srcDir,
          outputDir,
          verbose: options.verbose,
        });

        if (!result.success) {
          throw new Error(`Build failed: ${result.errors.join(', ')}`);
        }

        logger.info(chalk.green(`✅ Build successful: ${result.componentsProcessed} components processed`));
      }

      // Validate output directory
      if (!await fs.pathExists(outputDir)) {
        throw new Error(`Output directory does not exist: ${outputDir}. Run build first or use --no-build flag.`);
      }

      // Deploy using Shopify CLI
      await DeployCommand.deployToShopify({
        outputDir,
        theme: options.theme,
        store: options.store,
        environment: options.environment,
        backup: options.backup !== false,
        watch: options.watch,
        verbose: options.verbose,
      });

      logger.info(chalk.green('🎉 Deployment completed successfully!'));

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(chalk.red('Deployment failed:'), errorMessage);
      
      if (error instanceof Error && error.stack && logger.level === 'debug') {
        logger.debug('Stack trace:', error.stack);
      }

      process.exit(1);
    }
  }

  /**
   * Check if Shopify CLI is installed and accessible
   */
  private static async checkShopifyCLI(): Promise<void> {
    try {
      const { stdout } = await execAsync('shopify version');
      const version = stdout.trim();
      logger.debug(`Shopify CLI version: ${version}`);
      
      if (!version.includes('shopify')) {
        throw new Error('Invalid Shopify CLI response');
      }
    } catch (error) {
      logger.error(chalk.red('Shopify CLI is not installed or not accessible'));
      logger.info('Please install Shopify CLI: https://shopify.dev/docs/themes/tools/cli/install');
      throw new Error('Shopify CLI not found');
    }
  }

  /**
   * Deploy theme using Shopify CLI
   */
  private static async deployToShopify(options: {
    outputDir: string;
    theme?: string;
    store?: string;
    environment: string;
    backup: boolean;
    watch?: boolean;
    verbose?: boolean;
  }): Promise<void> {
    
    // Change to output directory for Shopify CLI commands
    const originalCwd = process.cwd();
    process.chdir(options.outputDir);

    try {
      // Create backup if requested
      if (options.backup) {
        await DeployCommand.createThemeBackup(options);
      }

      // Prepare deployment command
      const args = ['theme'];

      if (options.watch) {
        args.push('dev');
        logger.info(chalk.cyan('Starting Shopify development server with watch mode...'));
      } else {
        args.push('push');
        logger.info(chalk.cyan('Pushing theme to Shopify...'));
      }

      // Add theme parameter
      if (options.theme) {
        args.push('--theme', options.theme);
      }

      // Add store parameter
      if (options.store) {
        args.push('--store', options.store);
      }

      // Add environment-specific options
      switch (options.environment) {
        case 'production':
          args.push('--live');
          logger.warn(chalk.yellow('⚠️  Deploying to LIVE theme!'));
          break;
        case 'staging':
          // Add staging-specific logic if needed
          break;
        case 'development':
        default:
          // Development is default
          break;
      }

      // Add verbose flag
      if (options.verbose) {
        args.push('--verbose');
      }

      // Execute Shopify CLI command
      await DeployCommand.runShopifyCommand('shopify', args);

    } finally {
      // Restore original working directory
      process.chdir(originalCwd);
    }
  }

  /**
   * Create theme backup before deployment
   */
  private static async createThemeBackup(options: {
    theme?: string;
    store?: string;
    environment: string;
  }): Promise<void> {
    logger.info(chalk.yellow('💾 Creating theme backup...'));

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(process.cwd(), 'backups', `backup-${timestamp}`);

    try {
      // Ensure backup directory exists
      await fs.ensureDir(backupDir);

      const args = ['theme', 'pull'];

      // Add theme parameter
      if (options.theme) {
        args.push('--theme', options.theme);
      }

      // Add store parameter
      if (options.store) {
        args.push('--store', options.store);
      }

      // Set backup path
      args.push('--path', backupDir);

      // Execute backup command
      await DeployCommand.runShopifyCommand('shopify', args);

      logger.info(chalk.green(`✅ Backup created: ${backupDir}`));

    } catch (error) {
      logger.warn(chalk.yellow(`⚠️  Backup failed: ${error}`));
      logger.info('Continuing with deployment...');
    }
  }

  /**
   * Run Shopify CLI command with proper error handling
   */
  private static async runShopifyCommand(command: string, args: string[]): Promise<void> {
    return new Promise((resolve, reject) => {
      logger.debug(`Running: ${command} ${args.join(' ')}`);

      const child = spawn(command, args, {
        stdio: ['inherit', 'pipe', 'pipe'],
        shell: true,
      });

      let stdout = '';
      let stderr = '';

      child.stdout?.on('data', (data) => {
        const output = data.toString();
        stdout += output;
        
        // Log output in real-time
        process.stdout.write(output);
      });

      child.stderr?.on('data', (data) => {
        const output = data.toString();
        stderr += output;
        
        // Log errors in real-time
        process.stderr.write(output);
      });

      child.on('error', (error) => {
        reject(new Error(`Command failed: ${error.message}`));
      });

      child.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`Command exited with code ${code}`));
        }
      });

      // Handle Ctrl+C gracefully
      process.on('SIGINT', () => {
        logger.info(chalk.yellow('\nStopping deployment...'));
        child.kill('SIGINT');
        process.exit(0);
      });
    });
  }

  /**
   * Validate deployment configuration
   */
  private static validateDeploymentConfig(options: DeployOptions): void {
    if (options.environment === 'production' && !options.theme) {
      logger.warn(chalk.yellow('⚠️  Deploying to production without specifying theme'));
      logger.warn('This will deploy to the live theme. Use --theme to specify a theme ID.');
    }

    if (!options.store) {
      logger.info(chalk.blue('ℹ️  No store specified. Shopify CLI will prompt for store selection.'));
    }
  }
}