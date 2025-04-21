import { BaseService, type ServiceResponse } from './base.service';
import type { Controller } from '../types/controller.types';
import { controller } from '../stores/controller';
import { server } from '../api/server';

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

    public async getSoftwareVersion(): Promise<ServiceResponse<string>> {
        return this.handleResponse(
            this.retry(async () => {
                const response = await server.getSoftwareVersion();
                if (!response.success || !response.data) {
                    throw new Error('Failed to get software version');
                }
                return response.data.version;
            })
        );
    }

    public async getConfiguration(): Promise<ServiceResponse<Controller>> {
        return this.handleResponse(
            this.retry(async () => {
                const config = await server.getConfig();
                // Update the store with the new configuration
                controller.set(config);
                return config;
            })
        );
    }

    public async setConfiguration(config: Controller): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                await server.setConfig(config);
                // Update the store with the new configuration
                controller.set(config);
            })
        );
    }
}

// Export a singleton instance
export const systemService = SystemService.getInstance();
