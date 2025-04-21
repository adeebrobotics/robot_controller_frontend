import { BaseService, type ServiceResponse } from './base.service';
import { getServerInstance } from '../api/server-init';
import { controller } from '../stores/controller';
import { get } from 'svelte/store';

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

    public async setSpeed(conveyorIndex: number, speed: number): Promise<ServiceResponse<void>> {
        const store = get(controller);
        this.validateIndex(conveyorIndex, store.conveyors.length, 'conveyor');

        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.convSetSpd({
                    cnv_idx: conveyorIndex,
                    cnv_spd: speed
                });

                if (!response.success || response.data?.rslt !== 0) {
                    throw new Error(`Failed to set speed for conveyor ${conveyorIndex}`);
                }
            })
        );
    }

    public async interceptTarget(groupIndex: number, precision: number): Promise<ServiceResponse<void>> {
        const store = get(controller);
        this.validateIndex(groupIndex, store.groups.length, 'group');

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
        const store = get(controller);
        this.validateIndex(groupIndex, store.groups.length, 'group');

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
        const store = get(controller);
        this.validateIndex(groupIndex, store.groups.length, 'group');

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
        const store = get(controller);
        this.validateIndex(groupIndex, store.groups.length, 'group');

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
