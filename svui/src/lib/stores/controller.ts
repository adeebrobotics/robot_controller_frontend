import { writable } from 'svelte/store';
import type { Controller } from '../types/controller.types';
import type { CfgType } from '../types/controller.types';
import { CfgType as CfgTypeEnum } from '../types/controller.types';
import { loadConfiguration, writeConfiguration, getConnectionStatus } from '../api/config';
import { validateConfig } from '../utils/validation';
import defaultConfig from '../data/default_config.json';
import { logger } from '../logger';

// Create controller store with default config
export const createControllerStore = () => {
    const { subscribe, set, update } = writable<Controller>(defaultConfig);
    let originalConfig: Controller = { ...defaultConfig };

    return {
        subscribe,
        set,
        update: (updater) => {
            update(current => {
                const updated = updater(current);
                // Log when store is updated
                logger.debug('Controller store updated');
                return updated;
            });
        },
        async loadFromServer() {
            try {
                const config = await loadConfiguration();
                validateConfig(config, CfgTypeEnum.CONTROLLER);
                set(config);
                originalConfig = { ...config };
                logger.debug('Configuration loaded from server');
            } catch (error) {
                console.error('Failed to load configuration from server:', error instanceof Error ? error.message : String(error));
                throw error;
            }
        },
        async writeToServer() {
            const currentValue = await new Promise<Controller>((resolve) => {
                const unsubscribe = subscribe(value => {
                    unsubscribe();
                    resolve(value);
                });
            });

            try {
                await writeConfiguration(currentValue);
                originalConfig = { ...currentValue };
                logger.debug('Configuration written to server, originalConfig updated');
            } catch (error) {
                console.error('Failed to write configuration to server:', error instanceof Error ? error.message : String(error));
                throw error;
            }
        },
        resetConfig() {
            // Reset the current configuration to match the original server config
            set({ ...originalConfig });
            logger.debug('Configuration reset to server state');
        },
        hasChanges(): boolean {
            let hasChanges = false;
            subscribe(currentValue => {
                hasChanges = JSON.stringify(currentValue) !== JSON.stringify(originalConfig);
            })();
            return hasChanges;
        },
        async checkConnection() {
            return await getConnectionStatus();
        }
    };
};

export const controller = createControllerStore();
