import { beforeEach, describe, expect, it } from 'vitest';
import type { ApiResponse } from '$lib/api/types';
import { ApiStoreRequestTracker } from './api-store-tracker';
import { apiStore } from '$lib/stores/system/api.svelte';

if (typeof window === 'undefined') {
  Object.assign(globalThis, { window: globalThis });
}

describe('ApiStoreRequestTracker', () => {
  const tracker = new ApiStoreRequestTracker();

  beforeEach(() => {
    apiStore.clearWaiting();
    apiStore.clearLog();
    apiStore.resetServerState();
  });

  it('tracks a logical operation to completion', async () => {
    const result: ApiResponse<{ ready: boolean }> = {
      success: true,
      data: { ready: true },
      status: 200,
    };

    await expect(
      tracker.track({ method: 'GET', endpoint: 'status' }, async () => result)
    ).resolves.toBe(result);

    expect(apiStore.pendingCount).toBe(0);
    expect(apiStore.log.at(-1)).toMatchObject({
      method: 'GET',
      endpoint: 'status',
      success: true,
      status: 200,
      responseData: { ready: true },
    });
  });

  it('aborts and finalizes tracked operations when waiting is cleared', async () => {
    let signal: AbortSignal | undefined;
    const operation = tracker.track({ method: 'POST', endpoint: 'move' }, (requestSignal) => {
      signal = requestSignal;
      return new Promise<ApiResponse<never>>((resolve) => {
        requestSignal.addEventListener('abort', () => {
          resolve({ success: false, error: { code: 'CANCELLED', message: 'Cancelled' } });
        }, { once: true });
      });
    });

    apiStore.clearWaiting();

    await expect(operation).resolves.toMatchObject({
      success: false,
      error: { code: 'CANCELLED' },
    });
    expect(signal?.aborted).toBe(true);
    expect(apiStore.pendingCount).toBe(0);
    expect(apiStore.log.at(-1)).toMatchObject({
      success: false,
      error: { code: 'CANCELLED', message: 'Waiting cleared' },
    });
  });
});
