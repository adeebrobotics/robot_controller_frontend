import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios';
import { normalizeApiError } from './errors';
import type { HttpApi, HttpRequestOptions } from './types';
import type { ApiConfig, ApiResponse, HttpMethod } from '../types';

/** Generic HTTP client. It has no UI, request-tracking, or command-protocol dependencies. */
export class HttpApiClient implements HttpApi {
  private readonly axios: AxiosInstance;
  private readonly apiConfig: ApiConfig;

  constructor(config: ApiConfig) {
    this.apiConfig = { ...config };
    this.axios = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  get config(): ApiConfig {
    return { ...this.apiConfig };
  }

  async request<T>(
    method: HttpMethod,
    endpoint: string,
    data?: unknown,
    options: HttpRequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const { timeout, headers, params, signal } = options;
    const config: AxiosRequestConfig = {
      method,
      url: endpoint,
      ...(timeout !== undefined ? { timeout } : {}),
      ...(headers !== undefined ? { headers } : {}),
      ...(params !== undefined ? { params } : {}),
      ...(signal !== undefined ? { signal } : {}),
    };

    if (data !== undefined) config.data = data;

    try {
      const response = await this.axios.request<T>(config);
      return { success: true, data: response.data, status: response.status };
    } catch (error) {
      const apiError = normalizeApiError(error);
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      return { success: false, error: apiError, status };
    }
  }

  get<T>(endpoint: string, options?: HttpRequestOptions): Promise<ApiResponse<T>> {
    return this.request<T>('GET', endpoint, undefined, options);
  }

  post<T>(endpoint: string, data?: unknown, options?: HttpRequestOptions): Promise<ApiResponse<T>> {
    return this.request<T>('POST', endpoint, data, options);
  }
}
