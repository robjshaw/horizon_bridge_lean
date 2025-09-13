import express, { Express, Request, Response } from 'express';
import { createServer, Server } from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import path from 'path';
import { logger } from '../../logger';
import { FileWatcher, WatcherOptions, FileChangeEvent } from '../watcher/file-watcher';
import { ConfigManager } from '../../config/manager';
import open from 'open';

export interface DevServerOptions {
  port?: number;
  host?: string;
  openBrowser?: boolean;
  srcDir: string;
  outputDir: string;
  staticDir?: string;
}

export interface ClientMessage {
  type: 'ping' | 'reload-request';
  timestamp: number;
}

export interface ServerMessage {
  type: 'reload' | 'compilation-start' | 'compilation-success' | 'compilation-error' | 'pong';
  timestamp: number;
  data?: any;
}

export class DevServer {
  private app: Express;
  private server: Server | null = null;
  private wss: WebSocketServer | null = null;
  private fileWatcher: FileWatcher | null = null;
  private options: Required<DevServerOptions>;
  private clients: Set<WebSocket> = new Set();

  constructor(options: DevServerOptions) {
    this.options = {
      port: 3000,
      host: 'localhost',
      openBrowser: false,
      staticDir: options.outputDir,
      ...options,
    };

    this.app = express();
    this.setupExpress();
  }

  /**
   * Setup Express middleware and routes
   */
  private setupExpress(): void {
    // Enable JSON parsing
    this.app.use(express.json());

    // Serve static files from output directory
    if (this.options.staticDir) {
      this.app.use('/assets', express.static(path.join(this.options.staticDir, 'assets')));
      this.app.use('/snippets', express.static(path.join(this.options.staticDir, 'snippets')));
      this.app.use('/sections', express.static(path.join(this.options.staticDir, 'sections')));
      this.app.use('/templates', express.static(path.join(this.options.staticDir, 'templates')));
      this.app.use('/layout', express.static(path.join(this.options.staticDir, 'layout')));
      this.app.use('/config', express.static(path.join(this.options.staticDir, 'config')));
    }

    // Development preview route
    this.app.get('/', (req: Request, res: Response) => {
      res.send(this.generatePreviewHTML());
    });

    // API routes
    this.app.get('/api/status', (req: Request, res: Response) => {
      const watcherStatus = this.fileWatcher?.getStatus();
      res.json({
        server: {
          running: this.server !== null,
          port: this.options.port,
          host: this.options.host,
        },
        watcher: watcherStatus,
        clients: this.clients.size,
      });
    });

    // Health check
    this.app.get('/api/health', (req: Request, res: Response) => {
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });

    // Trigger manual reload
    this.app.post('/api/reload', (req: Request, res: Response) => {
      this.broadcastToClients({
        type: 'reload',
        timestamp: Date.now(),
      });
      res.json({ status: 'reload triggered' });
    });
  }

  /**
   * Generate HTML preview page with hot reload script
   */
  private generatePreviewHTML(): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Horizon Bridge - Development Preview</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      margin: 0;
      padding: 20px;
      background: #f8f9fa;
    }
    .header {
      background: white;
      padding: 20px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      margin-bottom: 20px;
    }
    .status {
      display: inline-block;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: bold;
    }
    .status.connected { background: #d4edda; color: #155724; }
    .status.disconnected { background: #f8d7da; color: #721c24; }
    .status.compiling { background: #fff3cd; color: #856404; }
    .preview-frame {
      background: white;
      border-radius: 8px;
      padding: 20px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .log {
      max-height: 200px;
      overflow-y: auto;
      background: #f1f3f4;
      padding: 10px;
      border-radius: 4px;
      font-family: monospace;
      font-size: 12px;
    }
    .log-entry {
      margin-bottom: 4px;
      padding: 2px 0;
    }
    .log-entry.error { color: #dc3545; }
    .log-entry.success { color: #28a745; }
    .log-entry.info { color: #17a2b8; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🌉 Horizon Bridge Development Server</h1>
    <div>
      Status: <span id="status" class="status disconnected">Disconnected</span>
      <span id="clients-count" style="margin-left: 10px;">0 clients</span>
    </div>
  </div>

  <div class="preview-frame">
    <h3>Development Console</h3>
    <div id="log" class="log"></div>
  </div>

  <script>
    const log = document.getElementById('log');
    const status = document.getElementById('status');
    const clientsCount = document.getElementById('clients-count');
    
    function addLogEntry(message, type = 'info') {
      const entry = document.createElement('div');
      entry.className = 'log-entry ' + type;
      entry.textContent = new Date().toLocaleTimeString() + ' - ' + message;
      log.appendChild(entry);
      log.scrollTop = log.scrollHeight;
      
      // Keep only last 50 entries
      while (log.children.length > 50) {
        log.removeChild(log.firstChild);
      }
    }

    function updateStatus(connected, compiling = false) {
      if (compiling) {
        status.textContent = 'Compiling...';
        status.className = 'status compiling';
      } else if (connected) {
        status.textContent = 'Connected';
        status.className = 'status connected';
      } else {
        status.textContent = 'Disconnected';
        status.className = 'status disconnected';
      }
    }

    // WebSocket connection for hot reload
    function connectWebSocket() {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(protocol + '//' + window.location.host);
      
      ws.onopen = () => {
        addLogEntry('Connected to development server', 'success');
        updateStatus(true);
      };
      
      ws.onclose = () => {
        addLogEntry('Disconnected from development server', 'error');
        updateStatus(false);
        // Attempt to reconnect after 3 seconds
        setTimeout(connectWebSocket, 3000);
      };
      
      ws.onerror = (error) => {
        addLogEntry('WebSocket error: ' + error, 'error');
      };
      
      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          
          switch (message.type) {
            case 'compilation-start':
              addLogEntry('Starting compilation...', 'info');
              updateStatus(true, true);
              break;
              
            case 'compilation-success':
              addLogEntry('Compilation successful', 'success');
              updateStatus(true, false);
              break;
              
            case 'compilation-error':
              addLogEntry('Compilation failed: ' + (message.data?.errors?.[0] || 'Unknown error'), 'error');
              updateStatus(true, false);
              break;
              
            case 'reload':
              addLogEntry('Reloading page...', 'info');
              setTimeout(() => window.location.reload(), 500);
              break;
              
            case 'pong':
              // Keep connection alive
              break;
          }
        } catch (e) {
          addLogEntry('Invalid message received', 'error');
        }
      };
      
      // Send ping every 30 seconds to keep connection alive
      setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping', timestamp: Date.now() }));
        }
      }, 30000);
    }
    
    // Start WebSocket connection
    connectWebSocket();
    
    // Fetch initial status
    fetch('/api/status')
      .then(response => response.json())
      .then(data => {
        clientsCount.textContent = data.clients + ' clients';
        addLogEntry('Development server ready', 'success');
      })
      .catch(() => {
        addLogEntry('Failed to fetch server status', 'error');
      });
  </script>
</body>
</html>`;
  }

  /**
   * Start the development server
   */
  async start(): Promise<void> {
    try {
      // Create HTTP server
      this.server = createServer(this.app);

      // Setup WebSocket server
      this.wss = new WebSocketServer({ server: this.server });
      this.setupWebSocket();

      // Setup file watcher
      const watcherOptions: WatcherOptions = {
        srcDir: this.options.srcDir,
        outputDir: this.options.outputDir,
      };
      this.fileWatcher = new FileWatcher(watcherOptions);
      this.setupFileWatcherEvents();

      // Start file watcher
      await this.fileWatcher.start();

      // Start HTTP server
      await new Promise<void>((resolve, reject) => {
        this.server!.listen(this.options.port, this.options.host, (error?: any) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });

      const url = `http://${this.options.host}:${this.options.port}`;
      logger.info(`Development server started at ${url}`);

      // Open browser if requested
      if (this.options.openBrowser) {
        await open(url);
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Failed to start development server:', errorMessage);
      throw error;
    }
  }

  /**
   * Stop the development server
   */
  async stop(): Promise<void> {
    logger.info('Stopping development server...');

    // Stop file watcher
    if (this.fileWatcher) {
      await this.fileWatcher.stop();
      this.fileWatcher = null;
    }

    // Close WebSocket connections
    if (this.wss) {
      this.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.close();
        }
      });
      this.wss.close();
      this.wss = null;
    }

    // Close HTTP server
    if (this.server) {
      await new Promise<void>((resolve) => {
        this.server!.close(() => resolve());
      });
      this.server = null;
    }

    this.clients.clear();
    logger.info('Development server stopped');
  }

  /**
   * Setup WebSocket server and client management
   */
  private setupWebSocket(): void {
    if (!this.wss) return;

    this.wss.on('connection', (ws: WebSocket) => {
      logger.debug('New WebSocket client connected');
      this.clients.add(ws);

      ws.on('close', () => {
        logger.debug('WebSocket client disconnected');
        this.clients.delete(ws);
      });

      ws.on('message', (data: Buffer) => {
        try {
          const message: ClientMessage = JSON.parse(data.toString());
          this.handleClientMessage(ws, message);
        } catch (error) {
          logger.warn('Invalid WebSocket message received');
        }
      });

      ws.on('error', (error) => {
        logger.warn('WebSocket client error:', error.message);
        this.clients.delete(ws);
      });
    });
  }

  /**
   * Handle messages from WebSocket clients
   */
  private handleClientMessage(ws: WebSocket, message: ClientMessage): void {
    switch (message.type) {
      case 'ping':
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: 'pong',
            timestamp: Date.now(),
          }));
        }
        break;

      case 'reload-request':
        this.broadcastToClients({
          type: 'reload',
          timestamp: Date.now(),
        });
        break;
    }
  }

  /**
   * Broadcast message to all connected WebSocket clients
   */
  private broadcastToClients(message: ServerMessage): void {
    const messageString = JSON.stringify(message);
    
    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(messageString);
      } else {
        // Remove dead connections
        this.clients.delete(client);
      }
    });

    logger.debug(`Broadcasted ${message.type} to ${this.clients.size} clients`);
  }

  /**
   * Setup file watcher event handlers for hot reload
   */
  private setupFileWatcherEvents(): void {
    if (!this.fileWatcher) return;

    this.fileWatcher.on('compilation-start', ({ files }) => {
      logger.debug(`Compilation started for ${files.length} files`);
      this.broadcastToClients({
        type: 'compilation-start',
        timestamp: Date.now(),
        data: { files },
      });
    });

    this.fileWatcher.on('compilation-success', ({ result, files, timestamp }) => {
      logger.info(`Hot reload: ${result.componentsProcessed} components updated`);
      this.broadcastToClients({
        type: 'compilation-success',
        timestamp: timestamp.getTime(),
        data: { result, files },
      });

      // Trigger reload after successful compilation
      setTimeout(() => {
        this.broadcastToClients({
          type: 'reload',
          timestamp: Date.now(),
        });
      }, 100);
    });

    this.fileWatcher.on('compilation-error', ({ errors, files, timestamp }) => {
      logger.error(`Hot reload compilation failed: ${errors.join(', ')}`);
      this.broadcastToClients({
        type: 'compilation-error',
        timestamp: timestamp.getTime(),
        data: { errors, files },
      });
    });

    this.fileWatcher.on('error', (error) => {
      logger.error('File watcher error:', error);
    });
  }

  /**
   * Get server status information
   */
  getStatus() {
    return {
      running: this.server !== null,
      port: this.options.port,
      host: this.options.host,
      clients: this.clients.size,
      watcher: this.fileWatcher?.getStatus(),
    };
  }
}