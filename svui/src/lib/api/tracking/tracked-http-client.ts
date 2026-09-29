import type { ApiConfig, ApiResponse, HttpMethod } from '../types';
import type { HttpApi, HttpRequestOptions } from '../base/types';
import { combineAbortSignals } from '../base/abort';
import type { RequestTracker } from './request-tracker';

/** Adds UI request tracking without coupling the HTTP client to Svelte stores. */
export class TrackedHttpClient implements HttpApi {
  constructor(
    private readonly client: HttpApi,
    private readonly tracker: RequestTracker
  ) {}

  get config(): ApiConfig {
    return this.client.config;
  }

  request<T>(method: HttpMethod, endpoint: string, data?: unknown, options: HttpRequestOptions = {}): Promise<ApiResponse<T>> {
    return this.tracker.track({ method, endpoint, requestData: data }, async (trackingSignal) => {
      const combined = combineAbortSignals(options.signal, trackingSignal);
      try {
        return await this.client.request<T>(method, endpoint, data, {
          ...options,
          signal: combined.signal,
        });
      } finally {
        combined.dispose();
      }
    });
  }

  get<T>(endpoint: string, options?: HttpRequestOptions): Promise<ApiResponse<T>> {
    return this.request<T>('GET', endpoint, undefined, options);
  }

  post<T>(endpoint: string, data?: unknown, options?: HttpRequestOptions): Promise<ApiResponse<T>> {
    return this.request<T>('POST', endpoint, data, options);
  }
}
