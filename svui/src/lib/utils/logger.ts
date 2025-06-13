import pino, { type Logger, type LoggerOptions } from 'pino';
export enum LogEnvironment {
    DEV,
    PROD
}

// Define our own logger interface that matches what we need
export interface CustomLogger {
    level: string;
    debug: (msg: string, ...args: any[]) => CustomLogger;
    info: (msg: string, ...args: any[]) => CustomLogger;
    warn: (msg: string, ...args: any[]) => CustomLogger;
    error: (msg: string, ...args: any[]) => CustomLogger;
    fatal: (msg: string, ...args: any[]) => CustomLogger;
    trace: (msg: string, ...args: any[]) => CustomLogger;
    silent: (msg: string, ...args: any[]) => CustomLogger;
    setLogLevel?: (env: LogEnvironment) => string;
}

const defaultLogLevel = 'debug'; // Set default to debug

// Helper function to handle the common logging logic
function createLogMethod(logFn: (prefix: string, msg: string, ...args: any[]) => void, prefix: string) {
    return (msg: string, ...args: any[]) => {
        if (args.length === 1 && typeof args[0] === 'object') {
            logFn(prefix, msg, args[0]);
        } else {
            logFn(prefix, msg, ...args);
        }
        return customLogger;
    };
}

// Create a custom logger implementation
const customLogger: CustomLogger = {
    level: defaultLogLevel,
    
    // Use the helper function to create each log method
    debug: createLogMethod((prefix, msg, ...args) => console.log(prefix, msg, ...args), '[DEBUG]'),
    info: createLogMethod((prefix, msg, ...args) => console.info(prefix, msg, ...args), '[INFO]'),
    warn: createLogMethod((prefix, msg, ...args) => console.warn(prefix, msg, ...args), '[WARN]'),
    error: createLogMethod((prefix, msg, ...args) => console.error(prefix, msg, ...args), '[ERROR]'),
    fatal: createLogMethod((prefix, msg, ...args) => console.error(prefix, msg, ...args), '[FATAL]'),
    trace: createLogMethod((prefix, msg, ...args) => console.trace(prefix, msg, ...args), '[TRACE]'),
    
    // Silent method doesn't log anything
    silent: (msg: string, ...args: any[]) => {
        // Does nothing in silent mode
        return customLogger;
    },
    
    // Set log level method
    setLogLevel: (env: LogEnvironment) => {
        return env === LogEnvironment.DEV ? 'debug' : 'info';
    }
};

console.log('Logger initialized with level:', customLogger.level);

// Export the logger instance
export const logger = customLogger;
