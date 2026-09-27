import type { ApiResponse } from '../types';
import type { CommandExecutor, CommandOptions } from '../commands/types';
import type { CommandEndpoint, CommandRequest, CommandResponse } from '../commands/endpoints';
import { combineAbortSignals } from '../base/abort';
import type { RequestTracker } from './request-tracker';

/** Tracks a logical command once while its internal POST/poll requests remain invisible. */
export class TrackedCommandClient implements CommandExecutor {
  constructor(
    private readonly commands: CommandExecutor,
    private readonly tracker: RequestTracker
  ) {}

  execute<K extends CommandEndpoint>(
    endpoint: K,
    data: CommandRequest<NoInfer<K>>,
    options: CommandOptions = {}
  ): Promise<ApiResponse<CommandResponse<K>>> {
    return this.tracker.track({ method: 'POST', endpoint, requestData: data }, async (trackingSignal) => {
      const combined = combineAbortSignals(options.signal, trackingSignal);
      try {
        return await this.commands.execute(endpoint, data, {
          ...options,
          signal: combined.signal,
        });
      } finally {
        combined.dispose();
      }
    });
  }
}
