import fs from 'fs-extra';
import { exec } from 'child_process';
import { promisify } from 'util';
import { logger } from '../../logger';

const execAsync = promisify(exec);

export class ValidationUtils {
  /**
   * Check if Node.js version meets minimum requirements
   */
  static validateNodeVersion(): boolean {
    const nodeVersion = process.version;
    const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
    
    if (majorVersion < 18) {
      logger.error(`Node.js version ${nodeVersion} is not supported. Please use Node.js 18 or higher.`);
      return false;
    }
    
    logger.debug(`Node.js version ${nodeVersion} is supported`);
    return true;
  }

  /**
   * Check if Shopify CLI is installed and accessible
   */
  static async validateShopifyCLI(cliPath?: string): Promise<boolean> {
    try {
      const command = cliPath || 'shopify';
      const { stdout } = await execAsync(`${command} version`);
      
      logger.debug(`Shopify CLI found: ${stdout.trim()}`);
      return true;
    } catch (error) {
      logger.warn('Shopify CLI not found. Please install it from https://shopify.dev/docs/themes/tools/cli');
      return false;
    }
  }

  /**
   * Validate directory exists and is writable
   */
  static async validateDirectory(dirPath: string, shouldExist = true): Promise<boolean> {
    try {
      const exists = await fs.pathExists(dirPath);
      
      if (shouldExist && !exists) {
        logger.error(`Directory does not exist: ${dirPath}`);
        return false;
      }
      
      if (!shouldExist && exists) {
        logger.error(`Directory already exists: ${dirPath}`);
        return false;
      }
      
      if (exists) {
        // Check if directory is writable
        await fs.access(dirPath, fs.constants.W_OK);
        logger.debug(`Directory is writable: ${dirPath}`);
      }
      
      return true;
    } catch (error) {
      logger.error(`Directory validation failed for ${dirPath}:`, error);
      return false;
    }
  }

  /**
   * Validate project name
   */
  static validateProjectName(name: string): boolean {
    const validNamePattern = /^[a-zA-Z0-9-_]+$/;
    
    if (!validNamePattern.test(name)) {
      logger.error('Project name can only contain letters, numbers, hyphens, and underscores');
      return false;
    }
    
    if (name.length < 2 || name.length > 50) {
      logger.error('Project name must be between 2 and 50 characters');
      return false;
    }
    
    return true;
  }

  /**
   * Validate Shopify store URL
   */
  static validateStoreUrl(store: string): boolean {
    const storePattern = /^[a-zA-Z0-9-]+\.myshopify\.com$/;
    
    if (!storePattern.test(store)) {
      logger.error('Store URL must be in format: store-name.myshopify.com');
      return false;
    }
    
    return true;
  }

  /**
   * Validate access token format
   */
  static validateAccessToken(token: string): boolean {
    if (!token || token.length < 10) {
      logger.error('Access token appears to be invalid (too short)');
      return false;
    }
    
    // Basic format validation - Shopify tokens are typically alphanumeric
    const tokenPattern = /^[a-zA-Z0-9_-]+$/;
    if (!tokenPattern.test(token)) {
      logger.error('Access token contains invalid characters');
      return false;
    }
    
    return true;
  }
}

export const validation = new ValidationUtils();