import { writable } from 'svelte/store';
import type { Controller } from '../types/controller.types';
import type { CfgType } from '../types/controller.types';
import { CfgType as CfgTypeEnum } from '../types/controller.types';
import { loadConfiguration, writeConfiguration } from '../api/config';
import { validateConfig } from '../utils/validation';
import defaultConfig from '../data/default_config.json';
import { logger } from '../logger';

interface ControllerState {
    configuration: Controller | null;
    configVersion: string | null;
    configurationError: string | null;
    configurationErrorDetails?: {
        type: 'validation' | 'network' | 'parse' | 'unknown';
        field?: string;
        expected?: string;
        message: string;
    } | null;
}

// Helper function to parse validation errors
function parseValidationError(error: Error): { field?: string; expected?: string; message: string } {
    const message = error.message;
    
    // Extract field name and expected type from validation error
    if (message.includes('Expected')) {
        const match = message.match(/Expected ([a-zA-Z_\d]+) to be ([a-zA-Z ]+)/);
        if (match) {
            return {
                field: match[1],
                expected: match[2],
                message: message
            };
        }
    }
    
    // Extract field details from other validation errors
    if (message.includes('must be')) {
        const match = message.match(/([a-zA-Z_\d\[\]]+) must be ([a-zA-Z ]+)/);
        if (match) {
            return {
                field: match[1],
                expected: match[2],
                message: message
            };
        }
    }
    
    return { message };
}

// Create controller store with initial state
const createControllerStore = () => {
    const { subscribe, set, update } = writable<ControllerState>({
        configuration: null,
        configVersion: null,
        configurationError: null,
        configurationErrorDetails: null
    });

    return {
        subscribe,
        set,
        update,
        
        // Load the default configuration for simulation mode
        loadDefaultConfig: () => {
            try {
                validateConfig(defaultConfig, CfgTypeEnum.CONTROLLER);
                update(state => ({
                    ...state,
                    configuration: defaultConfig,
                    configVersion: 'default',
                    configurationError: null,
                    configurationErrorDetails: null
                }));
                logger.debug('Default configuration loaded');
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : String(error);
                logger.error('Failed to load default configuration:', errorMessage);
                
                let errorDetails = null;
                if (error instanceof Error) {
                    errorDetails = {
                        type: 'validation',
                        ...parseValidationError(error),
                        message: errorMessage
                    };
                }
                
                update(state => ({
                    ...state,
                    configurationError: errorMessage,
                    configurationErrorDetails: errorDetails
                }));
                throw error;
            }
        },

        // Load configuration from server
        async loadFromServer() {
            try {
                const config = await loadConfiguration();
                validateConfig(config, CfgTypeEnum.CONTROLLER);
                
                // Extract version from server config
                const version = config.version
                
                update(state => ({
                    ...state,
                    configuration: config,
                    configVersion: version,
                    configurationError: null,
                    configurationErrorDetails: null
                }));
                logger.debug('Configuration loaded from server');
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : String(error);
                logger.error('Failed to load configuration from server:', errorMessage);
                
                let errorDetails = null;
                if (error instanceof Error) {
                    if (errorMessage.includes('ValidationError')) {
                        errorDetails = {
                            type: 'validation',
                            ...parseValidationError(error),
                            message: errorMessage
                        };
                    } else if (errorMessage.includes('NetworkError') || errorMessage.includes('Failed to fetch')) {
                        errorDetails = {
                            type: 'network',
                            message: 'Unable to connect to the server to retrieve configuration'
                        };
                    } else if (errorMessage.includes('SyntaxError') || errorMessage.includes('Unexpected token')) {
                        errorDetails = {
                            type: 'parse',
                            message: 'Server returned invalid JSON data'
                        };
                    } else {
                        errorDetails = {
                            type: 'unknown',
                            message: errorMessage
                        };
                    }
                }
                
                update(state => ({
                    ...state,
                    configurationError: errorMessage,
                    configurationErrorDetails: errorDetails
                }));
                throw error;
            }
        },

        // Write current configuration to server
        async writeToServer() {
            const state = await new Promise<ControllerState>((resolve) => {
                const unsubscribe = subscribe(value => {
                    unsubscribe();
                    resolve(value);
                });
            });

            if (!state.configuration) {
                const error = 'No configuration to write to server';
                logger.error(error);
                update(s => ({ 
                    ...s, 
                    configurationError: error,
                    configurationErrorDetails: {
                        type: 'unknown',
                        message: error
                    }
                }));
                throw new Error(error);
            }

            try {
                await writeConfiguration(state.configuration);
                logger.debug('Configuration written to server');
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : String(error);
                logger.error('Failed to write configuration to server:', errorMessage);
                
                let errorDetails = null;
                if (error instanceof Error) {
                    if (errorMessage.includes('NetworkError') || errorMessage.includes('Failed to fetch')) {
                        errorDetails = {
                            type: 'network',
                            message: 'Unable to connect to the server to save configuration'
                        };
                    } else {
                        errorDetails = {
                            type: 'unknown',
                            message: errorMessage
                        };
                    }
                }
                
                update(s => ({ 
                    ...s, 
                    configurationError: errorMessage,
                    configurationErrorDetails: errorDetails
                }));
                throw error;
            }
        },

        // Reset configuration error
        clearError: () => {
            update(state => ({
                ...state,
                configurationError: null,
                configurationErrorDetails: null
            }));
        },

        // Reset store to initial state
        reset: () => {
            set({
                configuration: null,
                configVersion: null,
                configurationError: null,
                configurationErrorDetails: null
            });
            logger.debug('Controller store reset to initial state');
        }
    };
};

// Create and export the store instance
export const controller = createControllerStore();
