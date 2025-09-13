#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { logger } from '../logger';
import { InitCommand } from './commands/init';
import { ConfigCommand } from './commands/config';
import { BuildCommand } from './commands/build';
import { DevCommand } from './commands/dev';
import { DeployCommand } from './commands/deploy';

const program = new Command();

async function main() {
  try {
    program
      .name('hzb')
      .description('Horizon Bridge Lean - Build Shopify Horizon themes with JSX')
      .version('0.1.0')
      .option('-v, --verbose', 'Enable verbose logging')
      .option('-c, --config <path>', 'Path to config file')
      .hook('preAction', (thisCommand) => {
        const options = thisCommand.opts();
        if (options.verbose) {
          logger.setLevel('debug');
        }
      });

    // Add commands
    program.addCommand(InitCommand.create());
    program.addCommand(ConfigCommand.create());
    program.addCommand(BuildCommand.create());
    DevCommand.register(program);
    DeployCommand.register(program);

    program
      .command('lint')
      .description('Lint theme files using Shopify theme check')
      .action(() => {
        logger.info(chalk.yellow('🚧 Lint command coming in Phase 4!'));
        logger.info('This will run theme check validation on your built theme.');
      });

    // Handle unknown commands
    program.on('command:*', () => {
      logger.error(chalk.red(`Unknown command: ${program.args.join(' ')}`));
      logger.info('Run "hzb --help" to see available commands.');
      process.exit(1);
    });

    // Show help if no command provided
    if (!process.argv.slice(2).length) {
      program.outputHelp();
      logger.info('');
      logger.info(chalk.blue('Quick start:'));
      logger.info('  hzb init my-theme    # Initialize new project');
      logger.info('  hzb config --interactive  # Set up configuration');
      logger.info('  hzb dev              # Start development (Phase 3)');
      return;
    }

    await program.parseAsync(process.argv);

  } catch (error) {
    logger.error('Command failed:', error);
    process.exit(1);
  }
}

// Handle unhandled promise rejections and exceptions
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception:', error);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', () => {
  logger.info('Received SIGINT, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Received SIGTERM, shutting down gracefully...');
  process.exit(0);
});

main().catch((error) => {
  logger.error('Application failed to start:', error);
  process.exit(1);
});