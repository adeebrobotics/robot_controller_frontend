import type { Controller } from '../types/controller.types';
import type { ApiResponse } from './types';
import { getServer } from './server';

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
            const response = await fetch('/api/config/controller_config');
            if (!response.ok) {
                throw new ConfigError(`Failed to load UI config: ${response.statusText}`, source);
            }
            return await response.json();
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
 */
export async function writeConfiguration(config: Controller): Promise<void> {
    const source = getConfigSource();
    try {
        if (source === ConfigSource.UI) {
            // UI server currently doesn't support writing config
            throw new ConfigError('Writing configuration to UI server is not supported', source);
        } else {
            const server = getServer();
            const response = await server.setConfig(config);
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
 * Get connection status for the current config source
 */
export async function getConnectionStatus(): Promise<{ connected: boolean; error?: string }> {
    const source = getConfigSource();
    try {
        if (source === ConfigSource.UI) {
            const response = await fetch('/api/config/controller_config');
            return {
                connected: response.ok,
                error: !response.ok ? response.statusText : undefined
            };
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
