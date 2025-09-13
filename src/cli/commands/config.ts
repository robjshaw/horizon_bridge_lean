import { Command } from 'commander';
import inquirer from 'inquirer';
import chalk from 'chalk';
import { ConfigOptions } from '../../types';
import { logger } from '../../logger';
import { ValidationUtils } from '../utils';
import { configManager } from '../../config/manager';

export class ConfigCommand {
  static create(): Command {
    return new Command('config')
      .description('Manage project configuration')
      .option('-i, --interactive', 'Interactive configuration setup')
      .option('-s, --store <store>', 'Shopify store URL')
      .option('-t, --access-token <token>', 'Shopify access token')
      .option('--theme-id <id>', 'Shopify theme ID')
      .option('--list', 'List current configuration')
      .action(async (options: ConfigOptions) => {
        await ConfigCommand.execute(options);
      });
  }

  static async execute(options: ConfigOptions): Promise<void> {
    try {
      if (options.list) {
        await this.listConfiguration();
        return;
      }

      if (options.interactive) {
        await this.interactiveSetup();
        return;
      }

      // Handle individual option updates
      if (options.store || options.accessToken || options.themeId) {
        await this.updateConfiguration(options);
        return;
      }

      // Default: show help
      logger.info(chalk.yellow('Use --interactive for guided setup or --list to view current config'));
      logger.info(chalk.gray('Example: hzb config --interactive'));
    } catch (error) {
      logger.error('Configuration failed:', error);
      process.exit(1);
    }
  }

  private static async listConfiguration(): Promise<void> {
    const config = await configManager.loadConfig();
    
    if (!config) {
      logger.info(chalk.yellow('No configuration found. Run "hzb config --interactive" to set up.'));
      return;
    }

    logger.info(chalk.blue('Current Configuration:'));
    logger.info('');
    
    logger.info(chalk.cyan('Shopify:'));
    logger.info(`  Store: ${config.shopify.store || chalk.gray('not set')}`);
    logger.info(`  Theme ID: ${config.shopify.themeId || chalk.gray('not set')}`);
    logger.info(`  Access Token: ${config.shopify.accessToken ? chalk.gray('***hidden***') : chalk.gray('not set')}`);
    logger.info(`  CLI Path: ${config.shopify.cliPath || chalk.gray('default')}`);
    
    logger.info('');
    logger.info(chalk.cyan('Build:'));
    logger.info(`  Source Dir: ${config.build.srcDir}`);
    logger.info(`  Output Dir: ${config.build.outputDir}`);
    logger.info(`  Assets Dir: ${config.build.assetsDir || chalk.gray('not set')}`);
    
    logger.info('');
    logger.info(chalk.cyan('Development:'));
    logger.info(`  Port: ${config.dev.port}`);
    logger.info(`  Hot Reload: ${config.dev.hotReload ? 'enabled' : 'disabled'}`);
    logger.info(`  Open Browser: ${config.dev.openBrowser ? 'yes' : 'no'}`);
    
    logger.info('');
    logger.info(chalk.cyan('Deploy:'));
    logger.info(`  Backup: ${config.deploy.backup ? 'enabled' : 'disabled'}`);
    logger.info(`  Lint: ${config.deploy.lint ? 'enabled' : 'disabled'}`);

    const configPath = configManager.getConfigPath();
    if (configPath) {
      logger.info('');
      logger.info(chalk.gray(`Config file: ${configPath}`));
    }
  }

  private static async interactiveSetup(): Promise<void> {
    logger.info(chalk.blue('🔧 Interactive Configuration Setup'));
    logger.info(chalk.gray('Press Enter to keep current values\n'));

    const currentConfig = await configManager.loadConfig();

    const questions = [
      {
        type: 'input',
        name: 'store',
        message: 'Shopify store URL (e.g., mystore.myshopify.com):',
        default: currentConfig?.shopify.store,
        validate: (input: string) => {
          if (!input.trim()) return 'Store URL is required';
          return ValidationUtils.validateStoreUrl(input) || 'Invalid store URL format';
        },
      },
      {
        type: 'password',
        name: 'accessToken',
        message: 'Shopify private app access token:',
        default: currentConfig?.shopify.accessToken,
        validate: (input: string) => {
          if (!input.trim()) return 'Access token is required';
          return ValidationUtils.validateAccessToken(input) || 'Invalid access token';
        },
      },
      {
        type: 'input',
        name: 'themeId',
        message: 'Theme ID (optional, leave empty for development theme):',
        default: currentConfig?.shopify.themeId,
        validate: (input: string) => {
          if (!input.trim()) return true; // Optional field
          return /^\d+$/.test(input) || 'Theme ID must be a number';
        },
      },
      {
        type: 'input',
        name: 'srcDir',
        message: 'Source directory:',
        default: currentConfig?.build.srcDir || 'src',
        validate: (input: string) => input.trim() ? true : 'Source directory is required',
      },
      {
        type: 'input',
        name: 'outputDir',
        message: 'Output directory:',
        default: currentConfig?.build.outputDir || 'dist',
        validate: (input: string) => input.trim() ? true : 'Output directory is required',
      },
      {
        type: 'input',
        name: 'assetsDir',
        message: 'Assets directory:',
        default: currentConfig?.build.assetsDir || 'assets',
      },
      {
        type: 'number',
        name: 'port',
        message: 'Development server port:',
        default: currentConfig?.dev.port || 3000,
        validate: (input: number) => {
          if (input < 1024 || input > 65535) {
            return 'Port must be between 1024 and 65535';
          }
          return true;
        },
      },
      {
        type: 'confirm',
        name: 'hotReload',
        message: 'Enable hot reload in development?',
        default: currentConfig?.dev.hotReload ?? true,
      },
      {
        type: 'confirm',
        name: 'openBrowser',
        message: 'Automatically open browser in development?',
        default: currentConfig?.dev.openBrowser ?? true,
      },
      {
        type: 'confirm',
        name: 'backup',
        message: 'Create backup before deployment?',
        default: currentConfig?.deploy.backup ?? true,
      },
      {
        type: 'confirm',
        name: 'lint',
        message: 'Run theme check before deployment?',
        default: currentConfig?.deploy.lint ?? true,
      },
    ];

    const answers = await inquirer.prompt(questions);

    // Build config object from answers
    const newConfig = {
      shopify: {
        store: answers.store,
        accessToken: answers.accessToken,
        themeId: answers.themeId || undefined,
      },
      build: {
        srcDir: answers.srcDir,
        outputDir: answers.outputDir,
        assetsDir: answers.assetsDir,
      },
      dev: {
        port: answers.port,
        hotReload: answers.hotReload,
        openBrowser: answers.openBrowser,
      },
      deploy: {
        backup: answers.backup,
        lint: answers.lint,
      },
    };

    // Validate and save configuration
    const validation = configManager.validateConfig(newConfig);
    
    if (!validation.valid) {
      logger.error('Configuration validation failed:');
      validation.errors.forEach(error => logger.error(`  ${error}`));
      process.exit(1);
    }

    if (validation.warnings.length > 0) {
      logger.warn('Configuration warnings:');
      validation.warnings.forEach(warning => logger.warn(`  ${warning}`));
    }

    await configManager.saveConfig(newConfig);
    
    logger.info(chalk.green('✅ Configuration saved successfully!'));
    
    // Suggest next steps
    logger.info(chalk.yellow('\nNext steps:'));
    logger.info('  hzb dev    # Start development server');
    logger.info('  hzb build  # Build theme for production');
  }

  private static async updateConfiguration(options: ConfigOptions): Promise<void> {
    const updates: any = {};

    if (options.store) {
      if (!ValidationUtils.validateStoreUrl(options.store)) {
        process.exit(1);
      }
      updates.shopify = { store: options.store };
    }

    if (options.accessToken) {
      if (!ValidationUtils.validateAccessToken(options.accessToken)) {
        process.exit(1);
      }
      updates.shopify = { ...updates.shopify, accessToken: options.accessToken };
    }

    if (options.themeId) {
      if (!/^\d+$/.test(options.themeId)) {
        logger.error('Theme ID must be a number');
        process.exit(1);
      }
      updates.shopify = { ...updates.shopify, themeId: options.themeId };
    }

    await configManager.saveConfig(updates);
    logger.info(chalk.green('✅ Configuration updated successfully!'));
  }
}