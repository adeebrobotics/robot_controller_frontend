import type { Controller } from '../types/controller.types';
import type { ConfigFileData } from '../api/types';
import { getServerInstance } from './api-runtime';

export class ConfigError extends Error {
    constructor(
        message: string,
        public details?: unknown
    ) {
        super(message);
        this.name = 'ConfigError';
    }
}

function unpackConfigResponse(data: ConfigFileData | Controller): { config: Controller; fileName: string } {
    if (typeof data === 'object' && data !== null && 'config' in data && data.config && typeof data.config === 'object') {
        return {
            config: data.config,
            fileName: typeof data.file_name === 'string' ? data.file_name : '',
        };
    }

    // Older controller builds return the active Controller directly from get_config.
    return { config: data as Controller, fileName: '' };
}

/**
 * Load configuration from the appropriate server
 */
export async function loadConfiguration(): Promise<{ config: Controller; fileName: string }> {
    try {
        const server = getServerInstance();
        const response = await server.config.getConfig();
        if (!response.success) {
            throw new ConfigError('Failed to load robot config');
        }
        return unpackConfigResponse(response.data);
    } catch (error) {
        if (error instanceof ConfigError) {
            throw error;
        }
        throw new ConfigError(
            `Failed to load configuration: ${error instanceof Error ? error.message : String(error)}`
        );
    }
}

/** Read a named configuration file without activating it. */
export async function readConfigurationFile(fileName: string): Promise<{ config: Controller; fileName: string }> {
    try {
        const response = await getServerInstance().config.readConfig(fileName);
        if (!response.success) throw new ConfigError(response.error?.message || 'Failed to read configuration file');
        return { config: response.data.config, fileName: response.data.file_name };
    } catch (error) {
        if (error instanceof ConfigError) throw error;
        throw new ConfigError(`Failed to read configuration: ${error instanceof Error ? error.message : String(error)}`);
    }
}

/** Activate a named configuration in the backend. */
export async function activateConfigurationFile(fileName: string): Promise<{ config: Controller; fileName: string }> {
    try {
        const response = await getServerInstance().config.loadConfig(fileName);
        if (!response.success) throw new ConfigError(response.error?.message || 'Failed to activate configuration file');
        return { config: response.data.config, fileName: response.data.file_name };
    } catch (error) {
        if (error instanceof ConfigError) throw error;
        throw new ConfigError(`Failed to activate configuration: ${error instanceof Error ? error.message : String(error)}`);
    }
}

/**
 * Write configuration to the appropriate server
 * @param config - Configuration to save
 * @param fileName - Optional filename (empty string = overwrite current file)
 */
export async function writeConfiguration(config: Controller, fileName: string = ''): Promise<void> {
    console.log('Writing configuration to server', config, fileName);
    try {
        const server = getServerInstance();
        const response = await server.config.saveConfig(config, fileName);
        if (!response.success) {
            throw new ConfigError('Failed to write robot config');
        }
    } catch (error) {
        if (error instanceof ConfigError) {
            throw error;
        }
        throw new ConfigError(
            `Failed to write configuration: ${error instanceof Error ? error.message : String(error)}`
        );
    }
}

/**
 * List available configuration files
 */
export async function listConfigurationFiles(): Promise<string[]> {
    try {
        const server = getServerInstance();
        const response = await server.config.getConfigFiles();
        if (!response.success) {
            throw new ConfigError('Failed to list config files');
        }
        return response.data || [];
    } catch (error) {
        if (error instanceof ConfigError) {
            throw error;
        }
        throw new ConfigError(
            `Failed to list configuration files: ${error instanceof Error ? error.message : String(error)}`
        );
    }
}

/**
 * Get connection status for the current config source
 */
export async function getConnectionStatus(): Promise<{ connected: boolean; error?: string }> {
    try {
        const server = getServerInstance();
        const response = await server.system.getSoftwareVersion();
        return {
            connected: response.success,
            error: !response.success ? 'Failed to connect to robot controller' : undefined
        };
    } catch (error) {
        return {
            connected: false,
            error: error instanceof Error ? error.message : String(error)
        };
    }
}
