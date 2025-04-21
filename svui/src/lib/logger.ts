import pino, { type Logger, type LoggerOptions } from 'pino';
export enum LogEnvironment {
    DEV,
    PROD
}

export type PinoLogger = Logger & {
    setLogLevel?: (env: LogEnvironment) => LoggerOptions['level'];
};

const defaultLogLevel = 'debug'; // Set default to debug

// Initialize Pino logger with appropriate options
const pinoLoggerInstance: PinoLogger = pino({
    level: defaultLogLevel,
    browser: {
        // Use custom serializers to handle the log output format
        serialize: true,
        // Define custom write functions for each log level
        write: {
            debug: (o: any) => {
                // Extract only what we need and log it
                if (typeof o === 'object' && o !== null) {
                    const message = o.msg || '';
                    // Remove internal properties
                    delete o.msg;
                    delete o.time;
                    delete o.level;
                    delete o.hostname;
                    delete o.pid;
                    
                    // Log message and remaining properties
                    console.log('[DEBUG]', message, o);
                } else {
                    console.log('[DEBUG]', o);
                }
            },
            info: (o: any) => {
                if (typeof o === 'object' && o !== null) {
                    const message = o.msg || '';
                    delete o.msg;
                    delete o.time;
                    delete o.level;
                    delete o.hostname;
                    delete o.pid;
                    console.info('[INFO]', message, o);
                } else {
                    console.info('[INFO]', o);
                }
            },
            warn: (o: any) => {
                if (typeof o === 'object' && o !== null) {
                    const message = o.msg || '';
                    delete o.msg;
                    delete o.time;
                    delete o.level;
                    delete o.hostname;
                    delete o.pid;
                    console.warn('[WARN]', message, o);
                } else {
                    console.warn('[WARN]', o);
                }
            },
            error: (o: any) => {
                if (typeof o === 'object' && o !== null) {
                    const message = o.msg || '';
                    delete o.msg;
                    delete o.time;
                    delete o.level;
                    delete o.hostname;
                    delete o.pid;
                    console.error('[ERROR]', message, o);
                } else {
                    console.error('[ERROR]', o);
                }
            },
            fatal: (o: any) => {
                if (typeof o === 'object' && o !== null) {
                    const message = o.msg || '';
                    delete o.msg;
                    delete o.time;
                    delete o.level;
                    delete o.hostname;
                    delete o.pid;
                    console.error('[FATAL]', message, o);
                } else {
                    console.error('[FATAL]', o);
                }
            }
        }
    }
});

// Set log level to debug in development
pinoLoggerInstance.level = 'debug';

console.log('Logger initialized with level:', pinoLoggerInstance.level);

// Export the logger instance
export const logger = pinoLoggerInstance;
