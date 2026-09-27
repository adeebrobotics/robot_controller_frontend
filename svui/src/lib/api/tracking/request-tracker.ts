import type { ApiResponse } from '../types';
import type { RequestMetadata } from '../commands/types';

export interface RequestTracker {
  track<T>(
    metadata: RequestMetadata,
    operation: (signal: AbortSignal) => Promise<ApiResponse<T>>
  ): Promise<ApiResponse<T>>;
}
