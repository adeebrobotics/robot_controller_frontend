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
} from './types';

/**
 * Base API class that handles HTTP communication with the robot controller.
 * Provides common functionality for all API endpoints including:
 * - Request/response handling
 * - Error management
 * - Retry logic
 */
export class BaseApi {
  private axiosInstance: AxiosInstance;
  private _config: ApiConfig;
  private static readonly DEFAULT_WAIT_TIME = 50; // 1 second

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
   * Make a request to the API with proper error handling
   */
  public async request<T = any>(
    method: HttpMethod,
    endpoint: string,
    data?: unknown,
    options: RequestOptions = {}
  ): Promise<ApiResponse<T>> {
    // Start API request logging if not silent
    const requestId = options.silent ? null : apiStore.beginRequest(method, endpoint, data);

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

      // Log successful request if not silent
      if (requestId) {
        apiStore.finishRequest(requestId, { 
          status: response.status, 
          responseData: response.data,
          method,
          endpoint
        });
      }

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

      // Log failed request if not silent
      if (requestId) {
        const status = (error as AxiosError).response?.status;
        apiStore.failRequest(requestId, { error: apiError, status, method });
      }

      return {
        success: false,
        data: undefined,
        error: apiError,
      };
    }
  }

  /**
   * Send a GET request and wait for completion
   */
  public async get<T = any>(
    endpoint: string, 
    options?: RequestOptions
  ): Promise<ApiResponse<T>> {
    return this.request<T>('GET', endpoint, undefined, options);
  }

  /**
   * Send a POST request and wait for completion
   */
  public async post<T = any>(
    endpoint: string, 
    data?: unknown, 
    options?: RequestOptions
  ): Promise<ApiResponse<T>> {
    return this.request<T>('POST', endpoint, data, options);
  }

  /**
   * Send a command and wait for its completion
   * This is used for long-running operations that follow the POST/GET pattern
   * Tracks the overall lifecycle in apiStore as a single unified operation
   */
  public async reqAndWait<T extends BaseResponse>(
    endpoint: string,
    data?: unknown,
    options: RequestOptions & { maxAttempts?: number; waitTime?: number } = {}
  ): Promise<ApiResponse<T>> {
    const { maxAttempts = 40, waitTime = BaseApi.DEFAULT_WAIT_TIME } = options;
    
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
    
    // Start unified API request logging in apiStore for the entire reqAndWait operation
    const requestId = options.silent ? null : apiStore.beginRequest('POST', endpoint, dataWithCmdIdx);

    // Send initial POST request with cmd_idx (silently so polling/post doesn't flicker pendingCount)
    const postResponse = await this.request<T>('POST', endpoint, dataWithCmdIdx, { ...options, silent: true });
    logger.info('POST Response for endpoint:', endpoint, postResponse);
    if (!postResponse.success) {
      if (requestId) {
        apiStore.failRequest(requestId, { error: postResponse.error || { code: 'POST_ERROR', message: 'Initial POST failed' }, method: 'POST' });
      }
      return postResponse;
    }

    // Poll with GET using cmd_idx until completion or timeout
    let attempts = 0;
    while (attempts < maxAttempts) {
      // Check if waiting was cleared
      if (apiStore.waitClearVersion !== startVersion) {
        logger.info('Waiting cleared for endpoint:', endpoint);
        const cancelError = {
          code: 'CANCELLED',
          message: 'Waiting cleared'
        };
        if (requestId) {
          apiStore.failRequest(requestId, { error: cancelError, method: 'POST' });
        }
        return {
          success: false,
          data: undefined,
          error: cancelError
        };
      }

      await new Promise(resolve => setTimeout(resolve, waitTime));
      
      // Check again after timeout in case waiting was cleared during sleep
      if (apiStore.waitClearVersion !== startVersion) {
        logger.info('Waiting cleared during sleep for endpoint:', endpoint);
        const cancelError = {
          code: 'CANCELLED',
          message: 'Waiting cleared'
        };
        if (requestId) {
          apiStore.failRequest(requestId, { error: cancelError, method: 'POST' });
        }
        return {
          success: false,
          data: undefined,
          error: cancelError
        };
      }
      
      // Poll GET with cmd_idx in the path (silent to prevent log bloat and pending flicker)
      const pollEndpoint = `${endpoint}/${cmd_idx}`;
      const getResponse = await this.request<T>('GET', pollEndpoint, undefined, { ...options, silent: true });
      if (!getResponse.success) {
        if (requestId) {
          apiStore.failRequest(requestId, { error: getResponse.error || { code: 'POLL_ERROR', message: 'Poll request failed' }, method: 'POST' });
        }
        return getResponse;
      }

      if (getResponse.data?.done) {
        // Inspect hardware execution result (rslt == 0 is SUCCESS)
        if (getResponse.data.rslt !== 0) {
          const errHex = `0x${getResponse.data.rslt.toString(16).toUpperCase()}`;
          const hardwareError = {
            code: errHex,
            message: `Command ${endpoint} failed with error code ${errHex}`,
            details: getResponse.data
          };
          logger.warn(`Hardware execution error on ${endpoint}:`, hardwareError);
          if (requestId) {
            apiStore.failRequest(requestId, { error: hardwareError, status: 200, method: 'POST' });
          }
          return {
            success: false,
            data: getResponse.data,
            error: hardwareError
          };
        }

        if (requestId) {
          apiStore.finishRequest(requestId, {
            status: 200,
            responseData: getResponse.data,
            method: 'POST',
            endpoint
          });
        }
        return getResponse;
      }

      attempts++;
    }

    // Timeout
    const timeoutError = {
      code: 'TIMEOUT',
      message: `Operation ${endpoint} timed out after ${maxAttempts * waitTime}ms`,
      details: { maxAttempts, waitTime }
    };
    if (requestId) {
      apiStore.failRequest(requestId, { error: timeoutError, status: 408, method: 'POST' });
    }
    return {
      success: false,
      data: undefined,
      error: timeoutError
    };
  }

  // Configuration getters
  get config(): ApiConfig {
    return { ...this._config };
  }
}
