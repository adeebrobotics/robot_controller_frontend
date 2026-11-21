import { apiStore } from '$lib/stores/system/api.svelte';
import { normalizeApiError } from '$lib/api/base/errors';
import type { ApiResponse } from '$lib/api/types';
import type { RequestMetadata } from '$lib/api/commands/types';
import type { RequestTracker } from '$lib/api/tracking/request-tracker';

/** Bridges API operation lifecycles to the Svelte UI's request store. */
export class ApiStoreRequestTracker implements RequestTracker {
  async track<T>(
    metadata: RequestMetadata,
    operation: (signal: AbortSignal) => Promise<ApiResponse<T>>
  ): Promise<ApiResponse<T>> {
    let requestId: string;
    try {
      requestId = apiStore.beginRequest(metadata.method, metadata.endpoint, metadata.requestData);
    } catch (error) {
      if (apiStore.isServerDisabled) {
        return {
          success: false,
          error: {
            code: 'SERVER_DISABLED',
            message: apiStore.serverErrorMessage ?? 'Server actions are disabled',
          },
        };
      }
      return { success: false, error: normalizeApiError(error) };
    }

    const controller = new AbortController();
    const unregisterCancellation = apiStore.registerRequestCancellation(controller);

    try {
      const response = await operation(controller.signal);
      if (response.success) {
        apiStore.finishRequest(requestId, {
          status: response.status,
          responseData: response.data,
          method: metadata.method,
          endpoint: metadata.endpoint,
        });
      } else {
        apiStore.failRequest(requestId, {
          error: response.error,
          status: response.status,
          method: metadata.method,
        });
      }
      return response;
    } catch (error) {
      const apiError = normalizeApiError(error);
      apiStore.failRequest(requestId, { error: apiError, method: metadata.method });
      return { success: false, error: apiError };
    } finally {
      unregisterCancellation();
    }
  }
}
