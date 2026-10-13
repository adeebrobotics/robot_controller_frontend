import type { ApiError, ApiResponse, BaseResponse } from '../types';
import type { CommandExecutor, CommandOptions, CommandTransport } from './types';
import type { CommandEndpoint, CommandRequest, CommandResponse } from './endpoints';

export const DEFAULT_COMMAND_MAX_ATTEMPTS = 100;
export const DEFAULT_COMMAND_WAIT_TIME_MS = 50;
export const DEFAULT_COMMAND_TIMEOUT_MS =
  DEFAULT_COMMAND_MAX_ATTEMPTS * DEFAULT_COMMAND_WAIT_TIME_MS;

function failure<T>(error: ApiError, status?: number): ApiResponse<T> {
  return { success: false, error, status };
}

function delay(milliseconds: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.reject(signal.reason);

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
    typeof value.done === 'boolean' &&
    'rslt' in value &&
    typeof value.rslt === 'number' &&
    Number.isInteger(value.rslt) &&
    value.rslt >= 0 &&
    value.rslt <= 0xffff
  );
}

/** Implements the controller-specific POST-then-poll command protocol. */
export class CommandClient implements CommandExecutor {
  constructor(private readonly http: CommandTransport) {}

  async execute<K extends CommandEndpoint>(
    endpoint: K,
    data: CommandRequest<NoInfer<K>>,
    options: CommandOptions = {}
  ): Promise<ApiResponse<CommandResponse<K>>> {
    const {
      maxAttempts = DEFAULT_COMMAND_MAX_ATTEMPTS,
      waitTime = DEFAULT_COMMAND_WAIT_TIME_MS,
      ...requestOptions
    } = options;
    const { signal } = requestOptions;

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

    const postResponse = await this.http.post<CommandResponse<K>>(endpoint, payload, requestOptions);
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

      const response = await this.http.get<CommandResponse<K>>(`${endpoint}/${cmd_idx}`, requestOptions);
      if (!response.success) return response;

      if (!isCommandResponse(response.data)) {
        return failure(
          { code: 'INVALID_RESPONSE', message: `Invalid command response from ${endpoint}`, details: response.data },
          response.status
        );
      }

      if (response.data.done) {
        if (response.data.rslt !== 0) {
          const code = `0x${response.data.rslt.toString(16).toUpperCase()}`;
          return failure(
            {
              code,
              message: `Command ${endpoint} failed with error code ${code}`,
              details: response.data,
            },
            response.status
          );
        }

        return response;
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
  }
}
