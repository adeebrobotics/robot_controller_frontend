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

  it('shares an in-flight request for the same cache key', async () => {
    const cache = new InstantQueryCache(5000);
    const response: ApiResponse<StatusData> = {
      success: true,
      data: { rslt: 0, done: true, axes_status: [], groups_status: [] },
      status: 200,
    };
    let resolveFetch!: (value: ApiResponse<StatusData>) => void;
    const fetcher = vi.fn(() => new Promise<ApiResponse<StatusData>>((resolve) => {
      resolveFetch = resolve;
    }));

    const first = cache.execute('shared_key', fetcher);
    const second = cache.execute('shared_key', fetcher);
    await Promise.resolve();

    expect(fetcher).toHaveBeenCalledTimes(1);
    resolveFetch(response);

    const [firstResult, secondResult] = await Promise.all([first, second]);
    expect(firstResult).toEqual(secondResult);
    expect(firstResult.success).toBe(true);
  });

  it('does not coalesce requests with different cache keys', async () => {
    const cache = new InstantQueryCache(5000);
    const response: ApiResponse<StatusData> = {
      success: true,
      data: { rslt: 0, done: true, axes_status: [], groups_status: [] },
      status: 200,
    };
    const fetcher = vi.fn().mockResolvedValue(response);

    await Promise.all([
      cache.execute('first_key', fetcher),
      cache.execute('second_key', fetcher),
    ]);

    expect(fetcher).toHaveBeenCalledTimes(2);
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
