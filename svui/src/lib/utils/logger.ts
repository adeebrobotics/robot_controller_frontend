import type { MessageSource, MessageType } from '../types/syslog.types';
import { syslog } from '../services/syslog.service';
import { systemService } from '../services/system.service';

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
    enableSyslog: (enabled: boolean, source?: MessageSource) => CustomLogger;
}

interface LoggerConfig {
  level: keyof typeof logLevels;
  prefix?: string;
  enableSyslog?: boolean;
  syslogSource?: MessageSource;
}

const logLevels = {
    debug: 1,
    info: 2,
    warn: 3,
    error: 4,
    fatal: 5
};

const defaultLogLevel = 'error'; // Set default to error

// Helper function to handle the common logging logic
function createLogMethod(logFn: (prefix: string, msg: string, ...args: any[]) => void, prefix: string, level: keyof typeof logLevels, config: LoggerConfig) {
    return (msg: string, ...args: any[]) => {
        if (logLevels[level] >= logLevels[config.level as keyof typeof logLevels]) {
            if (args.length === 1 && typeof args[0] === 'object') {
                logFn(prefix, msg, args[0]);
            } else {
                logFn(prefix, msg, ...args);
            }
            if (config.enableSyslog) {
                // Map logger levels to syslog message types
                const syslogType: MessageType = level === 'warn' ? 'warning' : 
                                                level === 'fatal' ? 'error' : 
                                                level === 'debug' ? 'info' : 
                                                level as MessageType;
                syslog.log(syslogType, `${prefix} ${msg}`, config.syslogSource || 'system');
            }
        }
        return customLogger;
    };
}

// Create a custom logger implementation
const env = systemService.getEnvironmentInfo();
const config: LoggerConfig = {
    level: (env.mode === 'test' || env.mode === 'dev') ? 'debug' : 'info',
    prefix: '',
    enableSyslog: false,
    syslogSource: 'system'
};

const customLogger: CustomLogger = {
    level: config.level,
    
    // Use the helper function to create each log method
    debug: createLogMethod((prefix, msg, ...args) => console.log(prefix, msg, ...args), '[DEBUG]', 'debug', config),
    info: createLogMethod((prefix, msg, ...args) => console.info(prefix, msg, ...args), '[INFO]', 'info', config),
    warn: createLogMethod((prefix, msg, ...args) => console.warn(prefix, msg, ...args), '[WARN]', 'warn', config),
    error: createLogMethod((prefix, msg, ...args) => console.error(prefix, msg, ...args), '[ERROR]', 'error', config),
    fatal: createLogMethod((prefix, msg, ...args) => console.error(prefix, msg, ...args), '[FATAL]', 'fatal', config),
    trace: createLogMethod((prefix, msg, ...args) => console.trace(prefix, msg, ...args), '[TRACE]', 'debug', config),
    
    // Silent method doesn't log anything
    silent: (msg: string, ...args: any[]) => {
        // Does nothing in silent mode
        return customLogger;
    },
    
    // Set log level method
    setLogLevel: (env: LogEnvironment) => {
        return env === LogEnvironment.DEV ? 'debug' : 'info';
    },
    
    // Enable/disable syslog integration
    enableSyslog: (enabled: boolean, source: MessageSource = 'system') => {
        config.enableSyslog = enabled;
        config.syslogSource = source;
        return customLogger;
    }
};

console.log(`Logger initialized with level: ${customLogger.level} (mode: ${env.mode})`);

// Export the logger instance
export const logger = customLogger;
