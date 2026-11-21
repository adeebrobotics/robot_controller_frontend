import { beforeEach, describe, expect, it, vi } from 'vitest';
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

  it('triggers master timeout circuit breaker after 120s of continuous pending work', async () => {
    vi.useFakeTimers();
    try {
      let signal: AbortSignal | undefined;
      const operation = tracker.track({ method: 'POST', endpoint: 'req_op' }, (requestSignal) => {
        signal = requestSignal;
        return new Promise<ApiResponse<never>>((resolve) => {
          requestSignal.addEventListener('abort', () => {
            resolve({ success: false, error: { code: 'CANCELLED', message: 'Cancelled' } });
          }, { once: true });
        });
      });

      expect(apiStore.pendingCount).toBe(1);
      expect(apiStore.isServerDisabled).toBe(false);

      // At 60s, master timeout should not have triggered (since it was raised to 120s)
      vi.advanceTimersByTime(60000);
      expect(apiStore.isServerDisabled).toBe(false);
      expect(signal?.aborted).toBe(false);

      // At 120s, master timeout triggers and disables server
      vi.advanceTimersByTime(60000);
      expect(apiStore.isServerDisabled).toBe(true);
      expect(signal?.aborted).toBe(true);

      await expect(operation).resolves.toMatchObject({
        success: false,
        error: { code: 'CANCELLED' },
      });
      expect(apiStore.pendingCount).toBe(0);
      expect(apiStore.serverErrorMessage).toContain('No response from the server');
    } finally {
      vi.useRealTimers();
    }
  });
});
