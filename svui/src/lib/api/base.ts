import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosError } from 'axios';
import { logger } from '$lib/utils/logger';
import { apiStore } from '$lib/stores/system/api.svelte';
import type {
  ApiConfig,
  ApiResponse,
  ApiError,
  HttpMethod,
  RequestOptions,
  BaseResponse,
  CmdRspRslt
} from './types';

/**
 * Base API class that handles HTTP communication with the robot controller.
 * Provides common functionality for all API endpoints including:
 * - Request/response handling
 * - Error management
 * - Simulation mode
 * - Retry logic
 */
export class BaseApi {
  private axiosInstance: AxiosInstance;
  private _config: ApiConfig;
  private static readonly DEFAULT_WAIT_TIME = 1000; // 1 second

  constructor(config: ApiConfig) {
    this._config = config;
    this.axiosInstance = this.createAxiosInstance(config);
    this.setupInterceptors();
  }

  private createAxiosInstance(config: ApiConfig): AxiosInstance {
    return axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  private setupInterceptors(): void {
    // Request interceptor
    this.axiosInstance.interceptors.request.use(
      (config) => {
        // Add any request preprocessing here
        return config;
      },
      (error) => {
        return Promise.reject(this.handleError(error));
      }
    );

    // Response interceptor
    this.axiosInstance.interceptors.response.use(
      (response) => {
        return response;
      },
      (error) => {
        return Promise.reject(this.handleError(error));
      }
    );
  }

  private handleError(error: AxiosError): ApiError {
    if (error.response) {
      // Server responded with error
      return {
        code: error.response.status.toString(),
        message: error.response.statusText,
        details: error.response.data
      };
    } else if (error.request) {
      // Request made but no response
      return {
        code: 'NETWORK_ERROR',
        message: 'Network error occurred',
        details: error.request
      };
    } else {
      // Request setup error
      return {
        code: 'REQUEST_ERROR',
        message: error.message,
        details: error
      };
    }
  }

  /**
   * Make a request to the API with proper error handling and simulation mode support
   */
  protected async request<T extends BaseResponse>(
    method: HttpMethod,
    endpoint: string,
    data?: unknown,
    options: RequestOptions = {}
  ): Promise<ApiResponse<T>> {
    // Start API request logging
    const requestId = apiStore.beginRequest(method, endpoint, data);

    if (this._config.simulationMode) {
      const result = await this.handleSimulationMode<T>(method, endpoint, data);
      
      // Log simulation result
      if (result.success) {
        apiStore.finishRequest(requestId, { status: 200, responseData: result.data });
      } else {
        apiStore.failRequest(requestId, { 
          error: result.error || { code: 'SIMULATION_ERROR', message: 'Simulation mode error' },
          status: 500 
        });
      }
      
      return result;
    }

    try {
      const config: AxiosRequestConfig = {
        method,
        url: endpoint,
        ...options,
      };

      if (data && (method === 'POST')) {
        config.data = data;
      }
      const logdata = data || {data: 'No Data'}
      logger.debug('API Request', {
        endpoint, logdata
      })

      const response = await this.axiosInstance.request<T>(config);
      
      logger.debug('API Response', { 
        endpoint, 
        status: response.status,
        data: response.data 
      });

      // Log successful request
      apiStore.finishRequest(requestId, { 
        status: response.status, 
        responseData: response.data,
        method,
        endpoint
      });

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      const apiError = this.handleError(error as AxiosError);
      logger.error('API Error', { 
        endpoint, 
        error: apiError 
      });

      // Log failed request
      const status = (error as AxiosError).response?.status;
      apiStore.failRequest(requestId, { error: apiError, status, method });

      return {
        success: false,
        data: undefined,
        error: apiError,
      };
    }
  }

  /**
   * Handle simulation mode responses
   */
  private handleSimulationMode<T extends BaseResponse>(
    method: HttpMethod,
    endpoint: string,
    data?: unknown
  ): Promise<ApiResponse<T>> {
    logger.debug('[Simulation] API Request', { 
      method, 
      endpoint, 
      data 
    });
    
    // Return mock success response
    const mockResponse: T = {
      done: true,
      rslt: 0
    } as T;

    logger.debug('[Simulation] API Response', { 
      endpoint,
      data: mockResponse 
    });

    return Promise.resolve({
      success: true,
      data: mockResponse,
    });
  }

  /**
   * Send a GET request and wait for completion
   */
  protected async get<T extends BaseResponse>(
    endpoint: string, 
    options?: RequestOptions
  ): Promise<ApiResponse<T>> {
    return this.request<T>('GET', endpoint, undefined, options);
  }

  /**
   * Send a POST request and wait for completion
   */
  protected async post<T extends BaseResponse>(
    endpoint: string, 
    data?: unknown, 
    options?: RequestOptions
  ): Promise<ApiResponse<T>> {
    return this.request<T>('POST', endpoint, data, options);
  }

  /**
   * Send a command and wait for its completion
   * This is used for long-running operations that follow the POST/GET pattern
   * Prevents overlapping calls to the same endpoint
   */
  protected async reqAndWait<T extends BaseResponse>(
    endpoint: string,
    data?: unknown,
    options: RequestOptions & { maxAttempts?: number; waitTime?: number } = {}
  ): Promise<ApiResponse<T>> {
    const { maxAttempts = 10, waitTime = BaseApi.DEFAULT_WAIT_TIME } = options;
    
    // Check if reqAndWait is already active for this endpoint
    const reqAndWaitEntryId = apiStore.startReqAndWait(endpoint, data);
    if (!reqAndWaitEntryId) {
      logger.warn('reqAndWait call blocked - already active for endpoint:', endpoint);
      return {
        success: false,
        data: undefined,
        error: {
          code: 'OPERATION_IN_PROGRESS',
          message: `A reqAndWait operation is already in progress for endpoint: ${endpoint}`
        }
      };
    }

    try {
      // Capture the current wait clear version to detect if waiting is cleared
      const startVersion = apiStore.waitClearVersion;
      
      // Generate cmd_idx for this operation
      const cmd_idx = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);
      
      // Add cmd_idx to the data payload
      const dataWithCmdIdx = {
        ...(data as object),
        cmd_idx,
        rslt: 0xFFFF,
        done: false
      };
      
      // Send initial POST request with cmd_idx
      const postResponse = await this.request<T>('POST', endpoint, dataWithCmdIdx, options);
      logger.info('POST Response for endpoint:', endpoint, postResponse);
      if (!postResponse.success) {
        return postResponse;
      }

      // Poll with GET using cmd_idx until completion or timeout
      let attempts = 0;
      while (attempts < maxAttempts) {
        // Check if waiting was cleared
        if (apiStore.waitClearVersion !== startVersion) {
          logger.info('Waiting cleared for endpoint:', endpoint);
          return {
            success: false,
            data: undefined,
            error: {
              code: 'CANCELLED',
              message: 'Waiting cleared'
            }
          };
        }

        await new Promise(resolve => setTimeout(resolve, waitTime));
        logger.info('Waiting for response: ', waitTime);
        
        // Check again after timeout in case waiting was cleared during sleep
        if (apiStore.waitClearVersion !== startVersion) {
          logger.info('Waiting cleared during sleep for endpoint:', endpoint);
          return {
            success: false,
            data: undefined,
            error: {
              code: 'CANCELLED',
              message: 'Waiting cleared'
            }
          };
        }
        
        // Poll GET with cmd_idx in the path
        const pollEndpoint = `${endpoint}/${cmd_idx}`;
        const getResponse = await this.request<T>('GET', pollEndpoint, undefined, options);
        logger.info('GET Response for endpoint:', pollEndpoint, getResponse);
        if (!getResponse.success) {
          return getResponse;
        }

        if (getResponse.data?.done) {
          return getResponse;
        }

        attempts++;
      }

      // Timeout
      return {
        success: false,
        data: undefined,
        error: {
          code: 'TIMEOUT',
          message: 'Operation timed out',
          details: { maxAttempts, waitTime }
        }
      };
    } finally {
      // Always finish the reqAndWait operation, even on errors
      apiStore.finishReqAndWait(endpoint);
    }
  }

  // Configuration getters and setters
  get config(): ApiConfig {
    return { ...this._config };
  }

  set simulationMode(value: boolean) {
    this._config.simulationMode = value;
  }

  get simulationMode(): boolean {
    return this._config.simulationMode;
  }
}
