import { cosmiconfigSync } from 'cosmiconfig';
import fs from 'fs-extra';
import path from 'path';
import { HorizonConfig, ValidationResult } from '../types';
import { logger } from '../logger';

const CONFIG_NAME = 'horizon';

export class ConfigManager {
  private explorer = cosmiconfigSync(CONFIG_NAME);

  /**
   * Load configuration from file system
   */
  async loadConfig(configPath?: string): Promise<HorizonConfig | null> {
    try {
      const result = configPath 
        ? this.explorer.load(configPath)
        : this.explorer.search();

      if (!result) {
        logger.debug('No configuration file found');
        return null;
      }

      logger.debug(`Configuration loaded from: ${result.filepath}`);
      return this.validateAndNormalizeConfig(result.config, false);
    } catch (error) {
      logger.error('Failed to load configuration:', error);
      return null;
    }
  }

  /**
   * Save configuration to file
   */
  async saveConfig(config: Partial<HorizonConfig>, configPath?: string): Promise<void> {
    const targetPath = configPath || path.join(process.cwd(), 'horizon.config.js');
    
    // Merge with existing config if it exists
    const existingConfig = await this.loadConfig();
    const mergedConfig = this.mergeConfigs(existingConfig || this.getDefaultConfig(), config);

    const configContent = this.generateConfigFile(mergedConfig);
    
    await fs.writeFile(targetPath, configContent, 'utf-8');
    logger.info(`Configuration saved to: ${targetPath}`);
  }

  /**
   * Get default configuration
   */
  getDefaultConfig(): HorizonConfig {
    return {
      shopify: {
        store: '',
        accessToken: '',
        themeId: undefined,
        cliPath: undefined,
      },
      build: {
        srcDir: 'src',
        outputDir: 'dist',
        assetsDir: 'assets',
      },
      dev: {
        port: 3000,
        hotReload: true,
        openBrowser: true,
      },
      deploy: {
        backup: true,
        lint: true,
      },
    };
  }

  /**
   * Validate configuration
   */
  validateConfig(config: any): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Required fields validation (only when not empty)
    if (config.shopify?.store === undefined) {
      errors.push('shopify.store is required');
    }

    if (config.shopify?.accessToken === undefined) {
      errors.push('shopify.accessToken is required');
    }

    if (!config.build?.srcDir) {
      errors.push('build.srcDir is required');
    }

    if (!config.build?.outputDir) {
      errors.push('build.outputDir is required');
    }

    // Format validation
    if (config.shopify?.store && !config.shopify.store.includes('.myshopify.com')) {
      warnings.push('shopify.store should include .myshopify.com domain');
    }

    if (config.dev?.port && (config.dev.port < 1024 || config.dev.port > 65535)) {
      warnings.push('dev.port should be between 1024 and 65535');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Check if configuration file exists
   */
  async configExists(configPath?: string): Promise<boolean> {
    if (configPath) {
      return fs.pathExists(configPath);
    }

    const result = this.explorer.search();
    return result !== null;
  }

  /**
   * Get configuration file path
   */
  getConfigPath(): string | null {
    const result = this.explorer.search();
    return result?.filepath || null;
  }

  private validateAndNormalizeConfig(config: any, strict = true): HorizonConfig {
    if (strict) {
      const validation = this.validateConfig(config);
      
      if (!validation.valid) {
        throw new Error(`Invalid configuration: ${validation.errors.join(', ')}`);
      }

      if (validation.warnings.length > 0) {
        validation.warnings.forEach(warning => logger.warn(warning));
      }
    }

    return this.mergeConfigs(this.getDefaultConfig(), config);
  }

  private mergeConfigs(defaultConfig: HorizonConfig, userConfig: Partial<HorizonConfig>): HorizonConfig {
    return {
      shopify: { ...defaultConfig.shopify, ...userConfig.shopify },
      build: { ...defaultConfig.build, ...userConfig.build },
      dev: { ...defaultConfig.dev, ...userConfig.dev },
      deploy: { ...defaultConfig.deploy, ...userConfig.deploy },
    };
  }

  private generateConfigFile(config: HorizonConfig): string {
    return `module.exports = ${JSON.stringify(config, null, 2)};
`;
  }
}

// Export singleton instance
export const configManager = new ConfigManager();