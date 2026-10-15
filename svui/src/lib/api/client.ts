import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios';
import { normalizeApiError } from './base/errors';
import { combineAbortSignals } from './base/abort';
import type { HttpRequestOptions } from './base/types';
import type { CommandOptions, RequestMetadata } from './commands/types';
import type { RequestTracker } from './tracking/request-tracker';
import type { ApiConfig, ApiError, ApiResponse, BaseResponse, HttpMethod } from './types';

export const DEFAULT_COMMAND_MAX_ATTEMPTS = 100;
export const DEFAULT_COMMAND_WAIT_TIME_MS = 50;
export const DEFAULT_COMMAND_TIMEOUT_MS =
  DEFAULT_COMMAND_MAX_ATTEMPTS * DEFAULT_COMMAND_WAIT_TIME_MS;

function failure<T>(error: ApiError, status?: number): ApiResponse<T> {
  return { success: false, error, status };
}

function delay(milliseconds: number, signal?: AbortSignal): Promise<void> {
  if (milliseconds <= 0) {
    if (signal?.aborted) {
      return Promise.reject(signal.reason ?? new DOMException('Operation cancelled', 'AbortError'));
    }
    return Promise.resolve();
  }
  if (signal?.aborted) {
    return Promise.reject(signal.reason ?? new DOMException('Operation cancelled', 'AbortError'));
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const timeoutId = setTimeout(() => {
      settled = true;
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, milliseconds);

    const onAbort = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onAbort);
      reject(signal?.reason ?? new DOMException('Operation cancelled', 'AbortError'));
    };

    signal?.addEventListener('abort', onAbort, { once: true });
    if (signal?.aborted) onAbort();
  });
}

function isCommandResponse(value: unknown): value is BaseResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'done' in value &&
    typeof (value as BaseResponse).done === 'boolean' &&
    'rslt' in value &&
    typeof (value as BaseResponse).rslt === 'number' &&
    Number.isInteger((value as BaseResponse).rslt) &&
    (value as BaseResponse).rslt >= 0 &&
    (value as BaseResponse).rslt <= 0xffff
  );
}

export interface RobotApi {
  readonly config: ApiConfig;
  request<T>(
    method: HttpMethod,
    endpoint: string,
    data?: unknown,
    options?: HttpRequestOptions
  ): Promise<ApiResponse<T>>;
  get<T>(endpoint: string, options?: HttpRequestOptions): Promise<ApiResponse<T>>;
  post<T>(endpoint: string, data?: unknown, options?: HttpRequestOptions): Promise<ApiResponse<T>>;
  reqAndWait<T = unknown>(
    endpoint: string,
    data?: unknown,
    options?: CommandOptions
  ): Promise<ApiResponse<T>>;
}

/**
 * Unified API Client for the Adeeb Robotics Controller.
 * Handles HTTP transport, error normalization, command POST-then-poll protocol,
 * and optional UI request tracking.
 */
export class ApiClient implements RobotApi {
  private readonly axios: AxiosInstance;
  private readonly apiConfig: ApiConfig;

  constructor(
    config: ApiConfig,
    private readonly tracker?: RequestTracker
  ) {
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

  /** Direct HTTP transport with error normalization, without UI tracking wrapper. */
  private async rawRequest<T>(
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

  /** Sends an HTTP request with tracking applied if a tracker is configured. */
  async request<T>(
    method: HttpMethod,
    endpoint: string,
    data?: unknown,
    options: HttpRequestOptions = {}
  ): Promise<ApiResponse<T>> {
    if (!this.tracker) {
      return this.rawRequest<T>(method, endpoint, data, options);
    }

    const metadata: RequestMetadata = { method, endpoint, requestData: data };
    return this.tracker.track(metadata, async (trackingSignal) => {
      const combined = combineAbortSignals(options.signal, trackingSignal);
      try {
        return await this.rawRequest<T>(method, endpoint, data, {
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

  /**
   * Executes a long-running controller command via the POST-then-poll protocol.
   * Internal polling attempts are not individual UI-tracked operations; the command
   * is tracked once as a single logical operation.
   */
  async reqAndWait<T = unknown>(
    endpoint: string,
    data?: unknown,
    options: CommandOptions = {}
  ): Promise<ApiResponse<T>> {
    const executeInternal = async (signal?: AbortSignal): Promise<ApiResponse<T>> => {
      const {
        maxAttempts = DEFAULT_COMMAND_MAX_ATTEMPTS,
        waitTime = DEFAULT_COMMAND_WAIT_TIME_MS,
        ...reqOpts
      } = options;

      if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
        return failure({ code: 'INVALID_OPTIONS', message: 'maxAttempts must be a positive integer' });
      }
      if (!Number.isFinite(waitTime) || waitTime < 0) {
        return failure({ code: 'INVALID_OPTIONS', message: 'waitTime must be a non-negative number' });
      }
      if (signal?.aborted) {
        return failure({ code: 'CANCELLED', message: 'Command was cancelled before it started' });
      }
      if (data !== undefined && (typeof data !== 'object' || data === null || Array.isArray(data))) {
        return failure({ code: 'INVALID_PAYLOAD', message: 'Command payload must be an object' });
      }

      const cmd_idx = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);
      const payload = {
        ...(data as Record<string, unknown> | undefined),
        cmd_idx,
        rslt: 0xffff,
        done: false,
      };

      const postResponse = await this.rawRequest<T>('POST', endpoint, payload, { ...reqOpts, signal });
      if (!postResponse.success) return postResponse;

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
          await delay(waitTime, signal);
        } catch {
          return failure({ code: 'CANCELLED', message: 'Command polling was cancelled' });
        }

        if (signal?.aborted) {
          return failure({ code: 'CANCELLED', message: 'Command polling was cancelled' });
        }

        const pollResponse = await this.rawRequest<T>(
          'GET',
          `${endpoint}/${cmd_idx}`,
          undefined,
          { ...reqOpts, signal }
        );
        if (!pollResponse.success) return pollResponse;

        if (!isCommandResponse(pollResponse.data)) {
          return failure(
            { code: 'INVALID_RESPONSE', message: `Invalid command response from ${endpoint}`, details: pollResponse.data },
            pollResponse.status
          );
        }

        if (pollResponse.data.done) {
          if (pollResponse.data.rslt !== 0) {
            const code = `0x${pollResponse.data.rslt.toString(16).toUpperCase()}`;
            return failure(
              {
                code,
                message: `Command ${endpoint} failed with error code ${code}`,
                details: pollResponse.data,
              },
              pollResponse.status
            );
          }
          return pollResponse;
        }
      }

      return failure(
        {
          code: 'TIMEOUT',
          message: `Operation ${endpoint} timed out after ${maxAttempts * waitTime}ms`,
          details: { maxAttempts, waitTime },
        },
        408
      );
    };

    if (!this.tracker) {
      return executeInternal(options.signal);
    }

    const metadata: RequestMetadata = { method: 'POST', endpoint, requestData: data };
    return this.tracker.track(metadata, async (trackingSignal) => {
      const combined = combineAbortSignals(options.signal, trackingSignal);
      try {
        return await executeInternal(combined.signal);
      } finally {
        combined.dispose();
      }
    });
  }
}
