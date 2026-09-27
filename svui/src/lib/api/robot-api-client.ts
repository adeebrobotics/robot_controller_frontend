import type { ApiConfig, ApiResponse, HttpMethod } from './types';
import type { HttpApi, HttpRequestOptions } from './base/types';
import type { CommandExecutor, CommandOptions } from './commands/types';
import type { CommandEndpoint, CommandRequest, CommandResponse } from './commands/endpoints';

export interface CommandApi {
  reqAndWait<K extends CommandEndpoint>(
    endpoint: K,
    data: CommandRequest<NoInfer<K>>,
    options?: CommandOptions
  ): Promise<ApiResponse<CommandResponse<K>>>;
}

export interface RobotApi extends HttpApi, CommandApi {}

/** Composes generic HTTP operations with the controller's asynchronous command protocol. */
export class RobotApiClient implements RobotApi {
  constructor(
    private readonly http: HttpApi,
    private readonly commands: CommandExecutor
  ) {}

  get config(): ApiConfig {
    return this.http.config;
  }

  request<T>(
    method: HttpMethod,
    endpoint: string,
    data?: unknown,
    options?: HttpRequestOptions
  ): Promise<ApiResponse<T>> {
    return this.http.request<T>(method, endpoint, data, options);
  }

  get<T>(endpoint: string, options?: HttpRequestOptions): Promise<ApiResponse<T>> {
    return this.http.get<T>(endpoint, options);
  }

  post<T>(endpoint: string, data?: unknown, options?: HttpRequestOptions): Promise<ApiResponse<T>> {
    return this.http.post<T>(endpoint, data, options);
  }

  /** Execute a long-running controller command. The protocol is implemented by CommandExecutor. */
  reqAndWait<K extends CommandEndpoint>(
    endpoint: K,
    data: CommandRequest<NoInfer<K>>,
    options?: CommandOptions
  ): Promise<ApiResponse<CommandResponse<K>>> {
    return this.commands.execute(endpoint, data, options);
  }
}
