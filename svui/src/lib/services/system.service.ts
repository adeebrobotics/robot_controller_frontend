import { BaseService, type ServiceResponse } from './base.service';
import { getServerInstance } from './api-runtime';
import { logger } from '$lib/utils/logger';
import type {
    ApiResponse,
    BaseResponse,
    CoeNumObjectsData,
    CoeObjInfoData,
    CoeU8Data,
    CoeU16Data,
    CoeU32Data,
    InterfacesData,
    SwVersionResponse,
} from '../api/types';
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
 * - Software information
 * - Network initialization and control
 * - Slave and CoE management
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
                const response = await server.system.getSoftwareVersion();
                logger.debug('Get software version response:', response);
                if (!response.success || !response.data) {
                    throw new Error('Failed to get software version');
                }
                return response.data;
            })
        );
    }


    // Network Management (from NetworkService)

    public async resetController(): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.system.resetController();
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
                const response = await server.system.initNetwork();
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
                const response = await server.system.initAxes();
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
                const response = await server.system.requestPreOp();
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
                const response = await server.system.requestOp();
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
                const response = await server.system.getInterfaces();
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error('Failed to get interface status');
                }
                 return response.data;
            })
        );
    }

    public async emergencyStop(): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const response = await getServerInstance().system.emergencyStop();
                if (!response.success || !response.data?.done || response.data.rslt !== 0) {
                    throw new Error(response.error?.message || 'Failed to execute emergency stop');
                }
            })
        );
    }

    // Slave Management
    
    public async getSlaveCount(): Promise<ServiceResponse<number>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.system.getNumberOfSlaves();
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error('Failed to get slave count');
                }
                return response.data.num_slaves ?? response.data.num_slvs ?? 0;
            })
        );
    }

    public async getCoeObjectCount(slvIdx: number): Promise<ServiceResponse<CoeNumObjectsData>> {
        return this.handleResponse(
            this.retry(async () => {
                const response = await getServerInstance().system.getNumberOfCoeObjects(slvIdx);
                return this.requireSuccessfulCommand(response, 'Failed to get CoE object count');
            })
        );
    }

    public async getCoeObjectInfo(
        slvIdx: number,
        objIdx: number,
        subIndex: number
    ): Promise<ServiceResponse<CoeObjInfoData>> {
        return this.handleResponse(
            this.retry(async () => {
                const response = await getServerInstance().system.getCoeObjectInfoInst(slvIdx, objIdx, subIndex);
                return this.requireSuccessfulCommand(response, 'Failed to get CoE object metadata');
            })
        );
    }

    public async readCoeValue(
        slvIdx: number,
        index: number,
        subIndex: number,
        bitLength: 8 | 16 | 32
    ): Promise<ServiceResponse<CoeU8Data | CoeU16Data | CoeU32Data>> {
        return this.handleResponse(
            this.retry(async () => {
                const response = await getServerInstance().system.coeRead(slvIdx, index, subIndex, bitLength);
                return this.requireSuccessfulCommand(response, 'Failed to read CoE value');
            })
        );
    }

    public async writeCoeValue(
        slvIdx: number,
        index: number,
        subIndex: number,
        value: number,
        bitLength: 8 | 16 | 32
    ): Promise<ServiceResponse<CoeU8Data | CoeU16Data | CoeU32Data>> {
        return this.handleResponse(
            this.retry(async () => {
                const response = await getServerInstance().system.coeWrite(slvIdx, index, subIndex, value, bitLength);
                return this.requireSuccessfulCommand(response, 'Failed to write CoE value');
            })
        );
    }

    private requireSuccessfulCommand<T extends BaseResponse>(
        response: ApiResponse<T>,
        fallbackMessage: string
    ): T {
        if (!response.success || !response.data) {
            throw new Error(response.success ? fallbackMessage : response.error.message || fallbackMessage);
        }
        if (response.data.rslt !== 0) {
            throw new Error(fallbackMessage);
        }
        return response.data;
    }
}

// Export a singleton instance
export const systemService = SystemService.getInstance();
