import type { Controller } from '../types/controller.types';
import type { ApiResponse } from './types';
import { getServer } from './server';
import defaultConfig from '$lib/config/default_config.json';

export enum ConfigSource {
    UI = 'ui',
    ROBOT = 'robot'
}

export class ConfigError extends Error {
    constructor(
        message: string,
        public source: ConfigSource,
        public details?: unknown
    ) {
        super(message);
        this.name = 'ConfigError';
    }
}

/**
 * Determines which server to use for configuration operations
 */
export function getConfigSource(): ConfigSource {
    // For now, always use the robot controller
    // In the future, this could be based on user settings or environment
    return ConfigSource.ROBOT;
}

/**
 * Load configuration from the appropriate server
 */
export async function loadConfiguration(): Promise<Controller> {
    const source = getConfigSource();
    try {
        if (source === ConfigSource.UI) {
            // Return the default config directly instead of fetching from API
            return defaultConfig as unknown as Controller;
        } else {
            const server = getServer();
            const response = await server.getConfig();
            if (!response.success) {
                throw new ConfigError('Failed to load robot config', source);
            }
            return response.data as unknown as Controller;
        }
    } catch (error) {
        if (error instanceof ConfigError) {
            throw error;
        }
        throw new ConfigError(
            `Failed to load configuration from ${source}: ${error instanceof Error ? error.message : String(error)}`,
            source,
            error
        );
    }
}

/**
 * Write configuration to the appropriate server
 * @param config - Configuration to save
 * @param fileName - Optional filename (empty string = overwrite current file)
 */
export async function writeConfiguration(config: Controller, fileName: string = ''): Promise<void> {
    console.log('Writing configuration to server', config, fileName);
    const source = getConfigSource();
    try {
        if (source === ConfigSource.UI) {
            // UI server currently doesn't support writing config
            throw new ConfigError('Writing configuration to UI server is not supported', source);
        } else {
            const server = getServer();
            console.log('Writing configuration to server', config, fileName);
            const response = await server.saveConfig(config, fileName);
            if (!response.success) {
                throw new ConfigError('Failed to write robot config', source);
            }
        }
    } catch (error) {
        if (error instanceof ConfigError) {
            throw error;
        }
        throw new ConfigError(
            `Failed to write configuration to ${source}: ${error instanceof Error ? error.message : String(error)}`,
            source,
            error
        );
    }
}

/**
 * List available configuration files
 */
export async function listConfigurationFiles(): Promise<string[]> {
    const source = getConfigSource();
    try {
        if (source === ConfigSource.UI) {
            // UI server doesn't have config files
            return [];
        } else {
            const server = getServer();
            const response = await server.getConfigFiles();
            if (!response.success) {
                throw new ConfigError('Failed to list config files', source);
            }
            return response.data || [];
        }
    } catch (error) {
        if (error instanceof ConfigError) {
            throw error;
        }
        throw new ConfigError(
            `Failed to list configuration files from ${source}: ${error instanceof Error ? error.message : String(error)}`,
            source,
            error
        );
    }
}

/**
 * Get connection status for the current config source
 */
export async function getConnectionStatus(): Promise<{ connected: boolean; error?: string }> {
    const source = getConfigSource();
    try {
        if (source === ConfigSource.UI) {
            // UI source is always "connected" since we're using static data
            return { connected: true };
        } else {
            const server = getServer();
            const response = await server.getSoftwareVersion();
            return {
                connected: response.success,
                error: !response.success ? 'Failed to connect to robot controller' : undefined
            };
        }
    } catch (error) {
        return {
            connected: false,
            error: error instanceof Error ? error.message : String(error)
        };
    }
}
