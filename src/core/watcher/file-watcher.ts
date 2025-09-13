import chokidar from 'chokidar';
import { EventEmitter } from 'events';
import path from 'path';
import { logger } from '../../logger';
import { ThemeCompiler } from '../compiler';
import { BuildOptions } from '../../types/component';

export interface WatcherOptions {
  srcDir: string;
  outputDir: string;
  ignored?: string[];
  debounceMs?: number;
}

export interface FileChangeEvent {
  type: 'add' | 'change' | 'unlink';
  filePath: string;
  relativePath: string;
}

export class FileWatcher extends EventEmitter {
  private watcher: chokidar.FSWatcher | null = null;
  private compiler: ThemeCompiler;
  private options: WatcherOptions;
  private debounceTimer: NodeJS.Timeout | null = null;
  private pendingChanges: Set<string> = new Set();

  constructor(options: WatcherOptions) {
    super();
    this.options = {
      debounceMs: 300,
      ignored: ['**/node_modules/**', '**/.git/**', '**/dist/**'],
      ...options,
    };
    this.compiler = new ThemeCompiler();
  }

  /**
   * Start watching for file changes
   */
  async start(): Promise<void> {
    if (this.watcher) {
      logger.warn('File watcher is already running');
      return;
    }

    logger.info(`Starting file watcher on: ${this.options.srcDir}`);

    this.watcher = chokidar.watch(this.options.srcDir, {
      ignored: this.options.ignored,
      persistent: true,
      ignoreInitial: false,
      followSymlinks: false,
      cwd: this.options.srcDir,
    });

    // Set up event listeners
    this.watcher
      .on('add', (filePath) => this.handleFileChange('add', filePath))
      .on('change', (filePath) => this.handleFileChange('change', filePath))
      .on('unlink', (filePath) => this.handleFileChange('unlink', filePath))
      .on('error', (error) => {
        logger.error('File watcher error:', error);
        this.emit('error', error);
      })
      .on('ready', () => {
        logger.info('File watcher ready and watching for changes');
        this.emit('ready');
      });
  }

  /**
   * Stop watching for file changes
   */
  async stop(): Promise<void> {
    if (this.watcher) {
      logger.info('Stopping file watcher');
      await this.watcher.close();
      this.watcher = null;
      
      if (this.debounceTimer) {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = null;
      }
      
      this.pendingChanges.clear();
      this.emit('stopped');
    }
  }

  /**
   * Handle individual file changes with debouncing
   */
  private handleFileChange(type: 'add' | 'change' | 'unlink', filePath: string): void {
    const fullPath = path.resolve(this.options.srcDir, filePath);
    const relativePath = path.relative(this.options.srcDir, fullPath);

    logger.debug(`File ${type}: ${relativePath}`);

    // Only process JSX/TSX files and config files
    if (!this.shouldProcessFile(filePath)) {
      return;
    }

    // Add to pending changes
    this.pendingChanges.add(filePath);

    // Emit immediate event for UI feedback
    const changeEvent: FileChangeEvent = {
      type,
      filePath: fullPath,
      relativePath,
    };
    this.emit('file-change', changeEvent);

    // Debounce compilation
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = setTimeout(() => {
      this.processChanges();
    }, this.options.debounceMs);
  }

  /**
   * Determine if a file should trigger compilation
   */
  private shouldProcessFile(filePath: string): boolean {
    const ext = path.extname(filePath).toLowerCase();
    const basename = path.basename(filePath);

    // Process JSX/TSX component files
    if (['.jsx', '.tsx', '.js', '.ts'].includes(ext)) {
      return true;
    }

    // Process configuration files
    if (['hzb.config.js', 'hzb.config.json', 'package.json'].includes(basename)) {
      return true;
    }

    // Process CSS/SCSS files
    if (['.css', '.scss', '.sass'].includes(ext)) {
      return true;
    }

    return false;
  }

  /**
   * Process accumulated file changes
   */
  private async processChanges(): Promise<void> {
    if (this.pendingChanges.size === 0) {
      return;
    }

    const changedFiles = Array.from(this.pendingChanges);
    this.pendingChanges.clear();

    logger.info(`Processing ${changedFiles.length} file change(s)`);

    try {
      // Emit compilation start event
      this.emit('compilation-start', { files: changedFiles });

      const buildOptions: BuildOptions = {
        srcDir: this.options.srcDir,
        outputDir: this.options.outputDir,
        watch: true,
        verbose: false,
      };

      // Run compilation
      const result = await this.compiler.compile(buildOptions);

      if (result.success) {
        logger.info(`Compilation successful: ${result.componentsProcessed} components processed`);
        this.emit('compilation-success', { 
          result, 
          files: changedFiles,
          timestamp: new Date(),
        });
      } else {
        logger.error('Compilation failed:', result.errors);
        this.emit('compilation-error', { 
          errors: result.errors, 
          files: changedFiles,
          timestamp: new Date(),
        });
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('File processing error:', errorMessage);
      this.emit('compilation-error', { 
        errors: [errorMessage], 
        files: changedFiles,
        timestamp: new Date(),
      });
    }
  }

  /**
   * Get current watcher status
   */
  getStatus(): { running: boolean; watchedPath: string | null; pendingChanges: number } {
    return {
      running: this.watcher !== null,
      watchedPath: this.watcher ? this.options.srcDir : null,
      pendingChanges: this.pendingChanges.size,
    };
  }
}