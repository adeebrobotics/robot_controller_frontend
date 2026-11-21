import { BaseService, type ServiceResponse } from './base.service';
import { getServerInstance } from './api-runtime';
import { logger } from '../utils/logger';
import { syslog } from "./syslog.service";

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
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.workcell.convSetSpd(conveyorIndex, speed);

                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to set speed for conveyor ${conveyorIndex}`);
                }
            })
        );
    }

    public async calibratePos(conveyorIndex: number, cameraIndex: number): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.workcell.convCalibratePos(conveyorIndex, cameraIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    syslog.log("error", "conveyor calibrate pos failed with error code: 0x" + response.data?.rslt.toString(16).toUpperCase());
                    throw new Error(`Failed to calibrate position for conveyor ${conveyorIndex} using camera ${cameraIndex}`);
                }
                syslog.log("success", "conveyor calibrate pos succeded, please restart the server for the newly calibrated conveyor frame of reference to take effect");
            })
        );
    }

    public async convCamCalibratePos(groupIndex: number, conveyorIndex: number, cameraIndex: number): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.workcell.convCamCalibratePos(groupIndex, conveyorIndex, cameraIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    syslog.log("error", "conveyor camera calibrate pos failed with error code: 0x" + response.data?.rslt.toString(16).toUpperCase());
                    throw new Error(`Failed to calibrate conveyor camera position for conveyor ${conveyorIndex} using camera ${cameraIndex}`);
                }
                syslog.log("success", "conveyor camera calibrate pos succeded, please restart the server for the newly calibrated conveyor frame of reference to take effect");
            })
        );
    }


    public async interceptTarget(groupIndex: number, conveyorIndex: number, partIndex: number, label: string, dropRz: number): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.workcell.groupConvInterceptPickup(groupIndex, conveyorIndex, partIndex, label, dropRz);

                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to intercept target for group ${groupIndex}`);
                }
            })
        );
    }

    public async descendToTarget(groupIndex: number, conveyorIndex: number, _coordType?: string): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.workcell.groupConvDescend(groupIndex, conveyorIndex);

                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to descend to target for group ${groupIndex}`);
                }
            })
        );
    }

    public async trackTarget(groupIndex: number, conveyorIndex: number, _coordType?: string): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.workcell.groupConvTrackPickup(groupIndex, conveyorIndex);

                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to track target for group ${groupIndex}`);
                }
            })
        );
    }

    public async ascendFromTarget(groupIndex: number, conveyorIndex: number, _coordType?: string): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.workcell.groupConvAscend(groupIndex, conveyorIndex);

                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to ascend from target for group ${groupIndex}`);
                }
            })
        );
    }
}

// Export a singleton instance
export const conveyorService = ConveyorService.getInstance();
