import type { ApiResponse, BaseResponse } from '../types';
import type { CommandExecutor, CommandOptions } from '../commands/types';
import { combineAbortSignals } from '../base/abort';
import type { RequestTracker } from './request-tracker';

/** Tracks a logical command once while its internal POST/poll requests remain invisible. */
export class TrackedCommandClient implements CommandExecutor {
  constructor(
    private readonly commands: CommandExecutor,
    private readonly tracker: RequestTracker
  ) {}

  execute<T extends BaseResponse>(endpoint: string, data?: unknown, options: CommandOptions = {}): Promise<ApiResponse<T>> {
    return this.tracker.track({ method: 'POST', endpoint, requestData: data }, async (trackingSignal) => {
      const combined = combineAbortSignals(options.signal, trackingSignal);
      try {
        return await this.commands.execute<T>(endpoint, data, {
          ...options,
          signal: combined.signal,
        });
      } finally {
        combined.dispose();
      }
    });
  }
}
