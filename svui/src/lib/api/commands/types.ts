import type { ApiResponse, BaseResponse, HttpMethod } from '../types';
import type { HttpApi, HttpRequestOptions } from '../base/types';

export type CommandTransport = Pick<HttpApi, 'get' | 'post'>;

export interface CommandOptions extends HttpRequestOptions {
  maxAttempts?: number;
  waitTime?: number;
}

export interface CommandExecutor {
  execute<T extends BaseResponse>(
    endpoint: string,
    data?: unknown,
    options?: CommandOptions
  ): Promise<ApiResponse<T>>;
}

export interface RequestMetadata {
  method: HttpMethod;
  endpoint: string;
  requestData?: unknown;
}
