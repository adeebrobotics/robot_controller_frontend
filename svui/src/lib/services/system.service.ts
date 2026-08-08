import { BaseService, type ServiceResponse } from './base.service';
import type { Controller } from '../types/controller.types';
import { getServerInstance } from '../api/server';
import { logger } from '$lib/utils/logger';
import type { InterfacesData, SwVersionResponse } from '../api/types';
import { dev } from '$app/environment';

export interface EnvironmentInfo {
    mode: 'dev' | 'test' | 'build' | 'release';
    isDev: boolean;
    isProduction: boolean;
    nodeEnv: string;
}

export interface VersionInfo {
    version: string;
    buildTime: string;
}

/**
 * SystemService handles system-level operations including:
 * - Configuration management
 * - Software information
 * - Network initialization and control
 * - Slave management
 * - Environment and version information
 */
export class SystemService extends BaseService {
    private static instance: SystemService;

    private constructor() {
        super();
    }

    public static getInstance(): SystemService {
        if (!SystemService.instance) {
            SystemService.instance = new SystemService();
        }
        return SystemService.instance;
    }

    // Environment and Version Information
    
    public getEnvironmentInfo(): EnvironmentInfo {
        const nodeEnv = import.meta.env.NODE_ENV || 'development';
        const isRelease = typeof process !== 'undefined' ? process.env.RELEASE_MODE === 'true' : false;
        const isDev = dev;
        const isTest = nodeEnv === 'test';
        
        let mode: 'dev' | 'test' | 'build' | 'release';
        if (isRelease) {
            mode = 'release';
        } else if (isTest) {
            mode = 'test';
        } else if (isDev) {
            mode = 'dev';
        } else {
            mode = 'build';
        }

        return {
            mode,
            isDev: isDev || isTest, // Test mode behaves like dev for most purposes
            isProduction: !isDev && !isTest,
            nodeEnv
        };
    }

    public getVersionInfo(): VersionInfo {
        const version = import.meta.env.VITE_VERSION || '0.0.1';
        const buildTime = new Date().toISOString();

        return {
            version,
            buildTime
        };
    }

    // Software Information
    
    public async getSoftwareVersion(): Promise<ServiceResponse<SwVersionResponse>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.getSoftwareVersion();
                logger.debug('Get software version response:', response);
                if (!response.success || !response.data) {
                    throw new Error('Failed to get software version');
                }
                return response.data;
            })
        );
    }

    // Configuration Management
    
    public async getConfiguration(): Promise<ServiceResponse<Controller>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.getConfig();
                if (!response.success) {
                    throw new Error('Failed to get configuration');
                }
                // We need to cast the response data to Controller type
                // In a real application, you would validate the data structure
                return response.data as unknown as Controller;
            })
        );
    }

    public async setConfiguration(config: Controller, fileName: string = ''): Promise<ServiceResponse<Controller>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.saveConfig(config, fileName);
                if (!response.success) {
                    throw new Error('Failed to save configuration');
                }
                // Return the config instead of updating the store directly
                return config;
            })
        );
    }

    // Network Management (from NetworkService)

    public async resetController(): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.resetController();
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error('Reset controller failed');
                }
            })
        );
    }
    
    public async initNetwork(): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.initNetwork();
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error('Network initialization failed');
                }
            })
        );
    }

    public async initAxes(): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.initAxes();
                logger.info('Axes initialization response:', response);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error('Axes initialization failed');
                }
            })
        );
    }

    public async requestPreOperational(): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.requestPreOp();
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error('Failed to enter pre-operational mode');
                }
            })
        );
    }

    public async requestOperational(): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.requestOp();
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error('Failed to enter operational mode');
                }
            })
        );
    }

    public async getInterfaceList(): Promise<ServiceResponse<InterfacesData>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.getInterfaces();
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error('Failed to get interface status');
                }
                 return response.data;
            })
        );
    }

    // Slave Management
    
    public async getSlaveCount(): Promise<ServiceResponse<number>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.getNumberOfSlaves();
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error('Failed to get slave count');
                }
                return response.data.num_slvs || 0;
            })
        );
    }
}

// Export a singleton instance
export const systemService = SystemService.getInstance();
