import { BaseService, type ServiceResponse } from './base.service';
import { getServerInstance } from '../api/server-init';

export class NetworkService extends BaseService {
    private static instance: NetworkService;

    private constructor() {
        super();
    }

    public static getInstance(): NetworkService {
        if (!NetworkService.instance) {
            NetworkService.instance = new NetworkService();
        }
        return NetworkService.instance;
    }

    public async initNetwork(): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.initNetwork();
                if (!response.success || !response.data?.done) {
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
                if (!response.success || !response.data?.done) {
                    throw new Error('Axes initialization failed');
                }
            })
        );
    }

    public async requestPreOperational(): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                // Using the correct method name from ServerApi
                const response = await server.requestPreOp();
                if (!response.success || !response.data?.done) {
                    throw new Error('Failed to enter pre-operational mode');
                }
            })
        );
    }

    public async requestOperational(): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                // Using the correct method name from ServerApi
                const response = await server.requestOp();
                if (!response.success || !response.data?.done) {
                    throw new Error('Failed to enter operational mode');
                }
            })
        );
    }

    public async getSlaveCount(): Promise<ServiceResponse<number>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.getNumberOfSlaves();
                if (!response.success || response.data?.rslt !== 0) {
                    throw new Error('Failed to get slave count');
                }
                // Access num_slvs from the data property
                return response.data?.num_slvs || 0;
            })
        );
    }
}

// Export a singleton instance
export const networkService = NetworkService.getInstance();
