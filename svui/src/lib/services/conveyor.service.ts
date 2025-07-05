import { BaseService, type ServiceResponse } from './base.service';
import { getServerInstance } from '../api/server';
import { controllerStore as controller } from '../stores/controller/index.svelte';
import { get } from 'svelte/store';
import { logger } from '$lib/utils/logger';

export class ConveyorService extends BaseService {
    private static instance: ConveyorService;

    private constructor() {
        super();
    }

    public static getInstance(): ConveyorService {
        if (!ConveyorService.instance) {
            ConveyorService.instance = new ConveyorService();
        }
        return ConveyorService.instance;
    }

    /**
     * Validate that the controller configuration exists and get it
     * @throws Error if controller configuration is not available
     */
    private validateConfiguration() {
        const store = get(controller);
        if (!store.configuration) {
            throw new Error('Controller configuration is not available');
        }
        return store.configuration;
    }

    public async setSpeed(conveyorIndex: number, speed: number): Promise<ServiceResponse<void>> {
        this.validateConfiguration();

        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.convSetSpd(conveyorIndex, speed);

                if (!response.success || response.data?.rslt !== 0) {
                    throw new Error(`Failed to set speed for conveyor ${conveyorIndex}`);
                }
            })
        );
    }

    public async interceptTarget(groupIndex: number, precision: number): Promise<ServiceResponse<void>> {
        this.validateConfiguration();

        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.groupConvInterceptPrcn({
                    grp_idx: groupIndex,
                    prcn: precision
                });

                if (!response.success || response.data?.rslt !== 0) {
                    throw new Error(`Failed to intercept target for group ${groupIndex}`);
                }
            })
        );
    }

    public async descendToTarget(groupIndex: number, precision: number): Promise<ServiceResponse<void>> {
        this.validateConfiguration();

        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.groupConvDescendPrcn({
                    grp_idx: groupIndex,
                    prcn: precision
                });

                if (!response.success || response.data?.rslt !== 0) {
                    throw new Error(`Failed to descend to target for group ${groupIndex}`);
                }
            })
        );
    }

    public async trackTarget(groupIndex: number, precision: number): Promise<ServiceResponse<void>> {
        this.validateConfiguration();

        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.groupConvTrackPrcn({
                    grp_idx: groupIndex,
                    prcn: precision
                });

                if (!response.success || response.data?.rslt !== 0) {
                    throw new Error(`Failed to track target for group ${groupIndex}`);
                }
            })
        );
    }

    public async ascendFromTarget(groupIndex: number, precision: number): Promise<ServiceResponse<void>> {
        this.validateConfiguration();

        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.groupConvAscendPrcn({
                    grp_idx: groupIndex,
                    prcn: precision
                });

                if (!response.success || response.data?.rslt !== 0) {
                    throw new Error(`Failed to ascend from target for group ${groupIndex}`);
                }
            })
        );
    }
}

// Export a singleton instance
export const conveyorService = ConveyorService.getInstance();
