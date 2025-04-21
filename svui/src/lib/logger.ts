import { browser } from '$app/environment';
import pino, { type Logger, type LoggerOptions } from 'pino';
import { get, readable, type Readable } from 'svelte/store';

export enum LogEnvironment {
    DEV,
    PROD
}

export type PinoLogger = Logger & {
    setLogLevel?: (env: LogEnvironment) => LoggerOptions['level'];
};

const defaultLogLevel = 'info';

// Initialize Pino logger with appropriate options
const pinoLoggerInstance: PinoLogger = (() => {
    let pinoOptions: LoggerOptions;
    
    if (browser) {
        pinoOptions = {
            browser: { asObject: false },
            level: defaultLogLevel,
            formatters: {
                level: label => {
                    return { level: label.toUpperCase() };
                },
            },
            transport: {
                target: 'pino-pretty',
                options: {
                    colorize: true,
                    levelFirst: true,
                    translateTime: true,
                },
            },
        };
    } else {
        pinoOptions = {
            level: defaultLogLevel,
            formatters: {
                level: label => {
                    return { level: label.toUpperCase() };
                },
            },
        };
    }
    
    return pino(pinoOptions);
})();

// Add method to change log level based on environment
pinoLoggerInstance.setLogLevel = (env: LogEnvironment) => {
    let logLevel: LoggerOptions['level'] = defaultLogLevel;
    
    switch (env) {
        case LogEnvironment.DEV:
            logLevel = 'debug';
            break;
        case LogEnvironment.PROD:
            logLevel = browser ? 'error' : 'info';
            break;
    }
    
    logger.info(`Setting log level to "${logLevel}"`);
    pinoLoggerInstance.level = logLevel;
    return logLevel;
};

// Create a readable store for the logger
const pinoLogger: Readable<PinoLogger> = readable<PinoLogger>(pinoLoggerInstance);

// Export the logger instance
export const logger = get(pinoLogger);
