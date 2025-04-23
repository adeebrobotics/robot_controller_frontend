import { writable } from 'svelte/store';
import type { Controller } from '../types/controller.types';
import { loadConfiguration, writeConfiguration, getConnectionStatus } from '../api/config';
import { validateConfig, ValidationError, CfgType } from '../utils/validation';
import defaultConfig from '../data/default_config.json';

// Create controller store with default config
export const createControllerStore = () => {
    const { subscribe, set, update } = writable<Controller>(defaultConfig);
    let originalConfig: Controller = { ...defaultConfig };

    return {
        subscribe,
        set: (value: Controller) => {
            try {
                validateConfig(value, CfgType.CONTROLLER);
                set(value);
            } catch (error) {
                if (error instanceof ValidationError) {
                    console.error('Controller validation failed:', error.message);
                    throw error;
                }
                throw new Error('Unexpected error while setting controller');
            }
        },
        update: (updater: (value: Controller) => Controller) => {
            update((current) => {
                const updated = updater(current);
                try {
                    validateConfig(updated, CfgType.CONTROLLER);
                    return updated;
                } catch (error) {
                    if (error instanceof ValidationError) {
                        console.error('Controller validation failed:', error.message);
                        throw error;
                    }
                    throw new Error('Unexpected error while updating controller');
                }
            });
        },
        updateConfig: <T extends ConfigType>(type: CfgType, index: number, value: T) => {
            update((current) => {
                try {
                    validateConfig(value, type);
                    const updated = { ...current };
                    
                    switch (type) {
                        case CfgType.AXIS:
                            updated.axes[index] = value as Axis;
                            break;
                        case CfgType.GROUP:
                            updated.groups[index] = value as Group;
                            break;
                        case CfgType.CAMERA:
                            updated.cameras[index] = value as Camera;
                            break;
                        case CfgType.CONVEYOR:
                            updated.conveyors[index] = value as Conveyor;
                            break;
                        case CfgType.PART:
                            updated.parts[index] = value as Part;
                            break;
                        default:
                            throw new Error(`Cannot update config of type ${type}`);
                    }
                    
                    return updated;
                } catch (error) {
                    if (error instanceof ValidationError) {
                        console.error('Configuration validation failed:', error.message);
                        throw error;
                    }
                    throw new Error('Unexpected error while updating configuration');
                }
            });
        },
        async loadFromServer() {
            try {
                const config = await loadConfiguration();
                validateConfig(config, CfgType.CONTROLLER);
                set(config);
                originalConfig = { ...config };
            } catch (error) {
                console.error('Failed to load configuration from server:', error instanceof Error ? error.message : String(error));
                throw error;
            }
        },
        async writeToServer() {
            let currentValue: Controller | undefined;
            subscribe(value => { currentValue = value; })();

            if (!currentValue) {
                throw new Error('Failed to get current configuration');
            }

            try {
                await writeConfiguration(currentValue);
                originalConfig = { ...currentValue };
            } catch (error) {
                console.error('Failed to write configuration to server:', error instanceof Error ? error.message : String(error));
                throw error;
            }
        },
        hasChanges(): boolean {
            if (!originalConfig) return false;
            
            let currentValue: Controller | undefined;
            subscribe(value => { currentValue = value; })();

            if (!currentValue) return false;
            return JSON.stringify(currentValue) !== JSON.stringify(originalConfig);
        },
        async checkConnection() {
            return await getConnectionStatus();
        }
    };
};

export const controller = createControllerStore();
