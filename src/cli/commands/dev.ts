import { Command } from 'commander';
import { ConfigManager } from '../../config/manager';
import { DevServer, DevServerOptions } from '../../core/server/dev-server';
import { logger } from '../../logger';
import chalk from 'chalk';
import path from 'path';
import fs from 'fs-extra';

export class DevCommand {
  static register(program: Command): void {
    program
      .command('dev')
      .description('Start development server with hot reload')
      .option('-p, --port <port>', 'development server port', '3000')
      .option('-h, --host <host>', 'development server host', 'localhost')
      .option('--no-open', 'do not open browser automatically')
      .option('-s, --src <dir>', 'source directory')
      .option('-o, --output <dir>', 'output directory')
      .option('-v, --verbose', 'verbose logging')
      .action((options) => DevCommand.execute(options));
  }

  static async execute(options: any): Promise<void> {
    try {
      // Set log level
      if (options.verbose) {
        logger.level = 'debug';
      }

      logger.info(chalk.blue('🌉 Starting Horizon Bridge development server...'));

      // Load configuration
      const configManager = new ConfigManager();
      const config = await configManager.loadConfig();
      
      if (!config) {
        throw new Error('Failed to load configuration. Please run "hzb config" first.');
      }

      // Validate source directory exists
      const srcDir = path.resolve(options.src || config.build.srcDir);
      const outputDir = path.resolve(options.output || config.build.outputDir);

      if (!await fs.pathExists(srcDir)) {
        throw new Error(`Source directory does not exist: ${srcDir}`);
      }

      // Ensure output directory exists
      await fs.ensureDir(outputDir);

      // Parse port
      const port = parseInt(options.port, 10);
      if (isNaN(port) || port < 1 || port > 65535) {
        throw new Error(`Invalid port number: ${options.port}`);
      }

      // Create development server options
      const serverOptions: DevServerOptions = {
        port,
        host: options.host,
        openBrowser: options.open !== false,
        srcDir,
        outputDir,
        staticDir: outputDir,
      };

      // Create and start development server
      const devServer = new DevServer(serverOptions);

      // Setup graceful shutdown
      const cleanup = async () => {
        logger.info(chalk.yellow('\nShutting down development server...'));
        try {
          await devServer.stop();
          logger.info(chalk.green('Development server stopped successfully'));
          process.exit(0);
        } catch (error) {
          logger.error('Error during shutdown:', error);
          process.exit(1);
        }
      };

      process.on('SIGINT', cleanup);
      process.on('SIGTERM', cleanup);

      // Start the server
      await devServer.start();

      const url = `http://${serverOptions.host}:${serverOptions.port}`;
      
      console.log();
      logger.info(chalk.green('✅ Development server started successfully!'));
      console.log();
      console.log(chalk.cyan('  Local:   ') + chalk.white(url));
      console.log(chalk.cyan('  Source:  ') + chalk.gray(srcDir));
      console.log(chalk.cyan('  Output:  ') + chalk.gray(outputDir));
      console.log();
      console.log(chalk.gray('  Hot reload is enabled. Edit your JSX components and see changes instantly.'));
      console.log(chalk.gray('  Press Ctrl+C to stop the server.'));
      console.log();

      // Keep the process running
      await new Promise(() => {}); // This will run indefinitely until interrupted

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(chalk.red('Failed to start development server:'), errorMessage);
      
      if (error instanceof Error && error.stack && logger.level === 'debug') {
        logger.debug('Stack trace:', error.stack);
      }

      process.exit(1);
    }
  }
}