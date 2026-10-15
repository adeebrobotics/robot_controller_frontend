import { BaseService, type ServiceResponse } from './base.service';
import { getServerInstance } from './api-runtime';
import { logger } from '../utils/logger';
import { syslog } from "./syslog.service";

export class ContainerService extends BaseService {
    private static instance: ContainerService;

    private constructor() {
        super();
    }

    public static getInstance(): ContainerService {
        if (!ContainerService.instance) {
            ContainerService.instance = new ContainerService();
        }
        return ContainerService.instance;
    }

    public async calibratePos(containerIndex: number, cameraIndex: number): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.workcell.contCalibratePos(containerIndex, cameraIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    syslog.log("error", "container calibrate pos failed with error code: 0x" + response.data?.rslt.toString(16).toUpperCase());
                    throw new Error(`Failed to calibrate position for container ${containerIndex} using camera ${cameraIndex}`);
                }
                syslog.log("success", "container calibrate pos succeded, please restart the server for the newly calibrated container frame of reference to take effect");
            })
        );
    }

    public async contCamCalibratePos(groupIndex: number, containerIndex: number, cameraIndex: number): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.workcell.contCamCalibratePos(groupIndex, containerIndex, cameraIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    syslog.log("error", "container camera calibrate pos failed with error code: 0x" + response.data?.rslt.toString(16).toUpperCase());
                    throw new Error(`Failed to calibrate container camera position for container ${containerIndex} using camera ${cameraIndex}`);
                }
                syslog.log("success", "container camera calibrate pos succeded, please restart the server for the newly calibrated container frame of reference to take effect");
            })
        );
    }

    public async interceptTarget(groupIndex: number, containerIndex: number, partIndex: number, label: string, dropRz: number = 0): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.workcell.groupContInterceptPickup(groupIndex, containerIndex, partIndex, dropRz);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to intercept target for group ${groupIndex}`);
                }
            })
        );
    }

    public async descendToTarget(groupIndex: number, containerIndex: number, _coordType?: string): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.workcell.groupContDescend(groupIndex, containerIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to descend to target for group ${groupIndex}`);
                }
            })
        );
    }

    public async trackTarget(groupIndex: number, containerIndex: number, _coordType?: string): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.workcell.groupContTrackPickup(groupIndex, containerIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to track target for group ${groupIndex}`);
                }
            })
        );
    }

    public async ascendFromTarget(groupIndex: number, containerIndex: number, _coordType?: string): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.workcell.groupContAscend(groupIndex, containerIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to ascend from target for group ${groupIndex}`);
                }
            })
        );
    }
}

// Export a singleton instance
export const containerService = ContainerService.getInstance();
