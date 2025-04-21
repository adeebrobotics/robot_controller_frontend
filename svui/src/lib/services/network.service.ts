import { BaseService, type ServiceResponse } from './base.service';
import { server } from '../api/server';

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
                const response = await server.initNetwork();
                if (!response.done) {
                    throw new Error('Network initialization failed');
                }
            })
        );
    }

    public async initAxes(): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const response = await server.initAxes();
                if (!response.done) {
                    throw new Error('Axes initialization failed');
                }
            })
        );
    }

    public async requestPreOperational(): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const response = await server.reqPreop();
                if (!response.done) {
                    throw new Error('Failed to enter pre-operational mode');
                }
            })
        );
    }

    public async requestOperational(): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const response = await server.reqOp();
                if (!response.done) {
                    throw new Error('Failed to enter operational mode');
                }
            })
        );
    }

    public async getSlaveCount(): Promise<ServiceResponse<number>> {
        return this.handleResponse(
            this.retry(async () => {
                const response = await server.getNumberOfSlaves();
                if (response.rslt !== 0) {
                    throw new Error('Failed to get slave count');
                }
                return response.num_slvs;
            })
        );
    }
}

// Export a singleton instance
export const networkService = NetworkService.getInstance();
