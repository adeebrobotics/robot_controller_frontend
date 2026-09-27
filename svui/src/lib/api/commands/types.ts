import type { ApiResponse, HttpMethod } from '../types';
import type { HttpApi, HttpRequestOptions } from '../base/types';
import type { CommandEndpoint, CommandRequest, CommandResponse } from './endpoints';

export type CommandTransport = Pick<HttpApi, 'get' | 'post'>;

export interface CommandOptions extends HttpRequestOptions {
  maxAttempts?: number;
  waitTime?: number;
}

export interface CommandExecutor {
  execute<K extends CommandEndpoint>(
    endpoint: K,
    data: CommandRequest<NoInfer<K>>,
    options?: CommandOptions
  ): Promise<ApiResponse<CommandResponse<K>>>;
}

export interface RequestMetadata {
  method: HttpMethod;
  endpoint: string;
  requestData?: unknown;
}
