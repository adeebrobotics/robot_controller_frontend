import type { ApiConfig, ApiResponse, HttpMethod } from '../types';

/** Options supported by the HTTP transport. Application options stay out of Axios config. */
export interface HttpRequestOptions {
  timeout?: number;
  headers?: Record<string, string>;
  params?: Record<string, unknown>;
  signal?: AbortSignal;
}

/** HTTP operations required by the endpoint clients. */
export interface HttpApi {
  readonly config: ApiConfig;
  request<T>(
    method: HttpMethod,
    endpoint: string,
    data?: unknown,
    options?: HttpRequestOptions
  ): Promise<ApiResponse<T>>;
  get<T>(endpoint: string, options?: HttpRequestOptions): Promise<ApiResponse<T>>;
  post<T>(endpoint: string, data?: unknown, options?: HttpRequestOptions): Promise<ApiResponse<T>>;
}
