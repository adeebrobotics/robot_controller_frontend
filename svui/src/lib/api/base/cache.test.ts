import { describe, expect, it, vi } from 'vitest';
import { InstantQueryCache } from './cache';
import type { ApiResponse, StatusData } from '../types';

describe('InstantQueryCache', () => {
  it('returns fresh data and caches the result on success', async () => {
    const cache = new InstantQueryCache(5000);
    const mockData: StatusData = {
      timestamp: 1000,
      rslt: 0,
      done: true,
      op_mode: 8,
      is_operational: true,
    } as any;

    const fetcher = vi.fn().mockResolvedValue({
      success: true,
      data: mockData,
      status: 200,
    } as ApiResponse<StatusData>);

    const result = await cache.execute('test_key', fetcher);

    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      op_mode: 8,
      isStale: false,
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('falls back to cached data with isStale: true on subsequent fetch failure', async () => {
    const cache = new InstantQueryCache(5000);
    const mockData: StatusData = {
      timestamp: 1000,
      rslt: 0,
      done: true,
      op_mode: 8,
    } as any;

    // First fetch succeeds
    await cache.execute('test_key', async () => ({
      success: true,
      data: mockData,
      status: 200,
    }));

    // Second fetch fails
    const failingFetcher = vi.fn().mockResolvedValue({
      success: false,
      error: { code: '500', message: 'Internal Server Error' },
    } as ApiResponse<StatusData>);

    const fallbackResult = await cache.execute('test_key', failingFetcher);

    expect(fallbackResult.success).toBe(true);
    expect(fallbackResult.data).toMatchObject({
      op_mode: 8,
      isStale: true,
    });
  });

  it('returns error when fetch fails and no cache entry exists', async () => {
    const cache = new InstantQueryCache(5000);
    const failingFetcher = vi.fn().mockResolvedValue({
      success: false,
      error: { code: '500', message: 'Internal Server Error' },
    } as ApiResponse<StatusData>);

    const result = await cache.execute('empty_key', failingFetcher);

    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('503');
  });

  it('clears cache on clear() call', async () => {
    const cache = new InstantQueryCache(5000);
    await cache.execute('test_key', async () => ({
      success: true,
      data: { rslt: 0, done: true } as any,
      status: 200,
    }));

    cache.clear();

    const failingFetcher = vi.fn().mockRejectedValue(new Error('Network error'));
    const result = await cache.execute('test_key', failingFetcher);

    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('503');
  });
});
