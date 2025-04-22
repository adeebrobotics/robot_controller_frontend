import { BaseService, type ServiceResponse } from './base.service';
import type { Controller } from '../types/controller.types';
import { controller } from '../stores/controller';
import { getServerInstance } from '../api/server-init';
import { logger } from '$lib/logger';
import type { SwVersionResponse } from '../api/types';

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
                const config = response.data as unknown as Controller;
                // Update the store with the new configuration
                controller.set(config);
                return config;
            })
        );
    }

    public async setConfiguration(config: Controller): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.setConfig(config);
                if (!response.success) {
                    throw new Error('Failed to set configuration');
                }
                // Update the store with the new configuration
                controller.set(config);
            })
        );
    }
}

// Export a singleton instance
export const systemService = SystemService.getInstance();
