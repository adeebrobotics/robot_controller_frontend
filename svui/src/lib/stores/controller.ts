import { writable } from 'svelte/store';
import type { Controller } from '../types/controller.types';
import { CfgType as CfgTypeEnum } from '../types/controller.types';
import { loadConfiguration, writeConfiguration } from '../api/config';
import { validateConfig } from '../utils/validation';
import defaultConfig from '../data/default_config.json';
import { logger } from '$lib/utils/logger';
import { systemStore } from './system';
import { derived } from 'svelte/store';
import type { Readable } from 'svelte/store';
import type { RobotModelType } from '$lib/services/robot_loader';
import { robotLoader } from '$lib/services/robot_loader';

interface ControllerState {
    configuration: Controller | null;
    originalConfiguration: Controller | null; // Track original state for change detection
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

// Helper function to check if two objects are deeply equal
function isEqual(obj1: any, obj2: any): boolean {
    return JSON.stringify(obj1) === JSON.stringify(obj2);
}

// Create controller store with initial state
const createControllerStore = () => {
    const { subscribe, set, update } = writable<ControllerState>({
        configuration: null,
        originalConfiguration: null,
        configVersion: null,
        configurationError: null,
        configurationErrorDetails: null
    });

    // Derived store for tracking changes
    const hasChanges: Readable<boolean> = derived(
        { subscribe },
        ($state) => {
            if (!$state.configuration || !$state.originalConfiguration) {
                return false;
            }
            return !isEqual($state.configuration, $state.originalConfiguration);
        }
    );

    return {
        subscribe,
        set,
        update,
        
        // Load the default configuration for simulation mode
        loadDefaultConfig: async () => {
            try {
                validateConfig(defaultConfig, CfgTypeEnum.CONTROLLER);
                
                update(state => ({
                    ...state,
                    configuration: defaultConfig,
                    originalConfiguration: JSON.parse(JSON.stringify(defaultConfig)), // Deep clone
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
                        type: 'validation' as const,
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
                
                // Extract version if it exists or use timestamp
                const version = 'version' in config ? String(config.version) : new Date().toISOString();
                
                update(state => ({
                    ...state,
                    configuration: config,
                    originalConfiguration: JSON.parse(JSON.stringify(config)), // Deep clone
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
                            type: 'validation' as const,
                            ...parseValidationError(error),
                            message: errorMessage
                        };
                    } else if (errorMessage.includes('NetworkError') || errorMessage.includes('Failed to fetch')) {
                        errorDetails = {
                            type: 'network' as const,
                            message: 'Unable to connect to the server to retrieve configuration'
                        };
                    } else if (errorMessage.includes('SyntaxError') || errorMessage.includes('Unexpected token')) {
                        errorDetails = {
                            type: 'parse' as const,
                            message: 'Server returned invalid JSON data'
                        };
                    } else {
                        errorDetails = {
                            type: 'unknown' as const,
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
                        type: 'unknown' as const,
                        message: error
                    }
                }));
                throw new Error(error);
            }

            try {
                await writeConfiguration(state.configuration);
                
                // Update original configuration to match current after successful save
                update(s => ({
                    ...s,
                    originalConfiguration: JSON.parse(JSON.stringify(s.configuration))
                }));
                
                logger.debug('Configuration written to server');
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : String(error);
                logger.error('Failed to write configuration to server:', errorMessage);
                
                let errorDetails = null;
                if (error instanceof Error) {
                    if (errorMessage.includes('NetworkError') || errorMessage.includes('Failed to fetch')) {
                        errorDetails = {
                            type: 'network' as const,
                            message: 'Unable to connect to the server to save configuration'
                        };
                    } else {
                        errorDetails = {
                            type: 'unknown' as const,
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

        // Reset configuration to original server state
        resetConfig: () => {
            update(state => {
                if (state.originalConfiguration) {
                    return {
                        ...state,
                        configuration: JSON.parse(JSON.stringify(state.originalConfiguration))
                    };
                }
                return state;
            });
            logger.debug('Configuration reset to server state');
        },

        // Check connection status
        async checkConnection() {
            try {
                // This would typically check if the server is reachable
                // For now, we'll use the systemStore's connection status
                const serverState = await new Promise<any>((resolve) => {
                    let unsubscribe: (() => void) | undefined;
                    unsubscribe = systemStore.subscribe((value: any) => {
                        if (unsubscribe) unsubscribe();
                        resolve(value);
                    });
                });
                
                return {
                    connected: serverState.isConnected,
                    error: serverState.error
                };
            } catch (error) {
                return {
                    connected: false,
                    error: error instanceof Error ? error.message : String(error)
                };
            }
        },

        // Get hasChanges status
        hasChanges: () => {
            let hasChangesValue = false;
            let unsubscribe: (() => void) | undefined;
            unsubscribe = hasChanges.subscribe(value => {
                hasChangesValue = value;
            });
            if (unsubscribe) unsubscribe();
            return hasChangesValue;
        },

        // Reset configuration error
        clearError: () => {
            update(state => ({
                ...state,
                configurationError: null,
                configurationErrorDetails: null
            }));
        },

        // Get robot model name from configuration
        getRobotModelName: (): RobotModelType => {
            let modelName: RobotModelType = 'ARC1000'; // Default
            
            // Get current state synchronously
            let unsubscribe: (() => void) | undefined;
            unsubscribe = subscribe(state => {
                if (state.configuration?.model && robotLoader.isModelSupported(state.configuration.model)) {
                    modelName = state.configuration.model as RobotModelType;
                }
            });
            if (unsubscribe) unsubscribe();
            
            return modelName;
        },

        // Reset store to initial state
        reset: () => {
            set({
                configuration: null,
                originalConfiguration: null,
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
