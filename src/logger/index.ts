import pino from 'pino';
import pretty from 'pino-pretty';

export interface LoggerOptions {
  level?: 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';
  pretty?: boolean;
}

class Logger {
  private logger: pino.Logger;

  constructor(options: LoggerOptions = {}) {
    const { level = 'info', pretty: usePretty = true } = options;

    const pinoOptions: pino.LoggerOptions = {
      level,
      timestamp: pino.stdTimeFunctions.isoTime,
    };

    if (usePretty && process.env.NODE_ENV !== 'test') {
      this.logger = pino(
        pinoOptions,
        pretty({
          colorize: true,
          translateTime: 'HH:MM:ss',
          ignore: 'pid,hostname',
          messageFormat: '{msg}',
          customPrettifiers: {
            level: (logLevel) => {
              return `[${String(logLevel).toUpperCase()}]`;
            },
          },
        })
      );
    } else {
      this.logger = pino(pinoOptions);
    }
  }

  trace(message: string, ...args: any[]) {
    this.logger.trace(message, ...args);
  }

  debug(message: string, ...args: any[]) {
    this.logger.debug(message, ...args);
  }

  info(message: string, ...args: any[]) {
    this.logger.info(message, ...args);
  }

  warn(message: string, ...args: any[]) {
    this.logger.warn(message, ...args);
  }

  error(message: string, ...args: any[]) {
    this.logger.error(message, ...args);
  }

  fatal(message: string, ...args: any[]) {
    this.logger.fatal(message, ...args);
  }

  child(bindings: Record<string, any>) {
    return new Logger({ level: this.logger.level as any });
  }

  setLevel(level: LoggerOptions['level']) {
    this.logger.level = level || 'info';
  }

  get level() {
    return this.logger.level;
  }

  set level(level: string) {
    this.logger.level = level;
  }
}

// Create default logger instance
export const logger = new Logger();

// Export Logger class for custom instances
export { Logger };