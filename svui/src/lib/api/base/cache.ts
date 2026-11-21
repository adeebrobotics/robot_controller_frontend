import type { ApiResponse, BaseResponse, ApiError } from '../types';

/**
 * Lightweight in-memory cache for high-frequency instant queries.
 * Provides fallback to recently cached data (marked with isStale: true) when
 * the backend is busy or an instant poll fails within the expiry window.
 */
export class InstantQueryCache {
  private readonly cache = new Map<string, { data: unknown; timestamp: number }>();
  private readonly inFlight = new Map<string, Promise<ApiResponse<BaseResponse>>>();

  constructor(public readonly expiryMs: number) {}

  execute<T extends BaseResponse>(
    cacheKey: string,
    fetcher: () => Promise<ApiResponse<T>>
  ): Promise<ApiResponse<T>> {
    const existingRequest = this.inFlight.get(cacheKey);
    if (existingRequest) return existingRequest as Promise<ApiResponse<T>>;

    const request = Promise.resolve().then(() => this.fetchAndCache(cacheKey, fetcher));
    this.inFlight.set(cacheKey, request as Promise<ApiResponse<BaseResponse>>);
    void request.then(() => {
      if (this.inFlight.get(cacheKey) === request) this.inFlight.delete(cacheKey);
    });
    return request;
  }

  private async fetchAndCache<T extends BaseResponse>(
    cacheKey: string,
    fetcher: () => Promise<ApiResponse<T>>
  ): Promise<ApiResponse<T>> {
    const now = Date.now();

    try {
      const response = await fetcher();
      if (response.success && response.data) {
        this.cache.set(cacheKey, { data: response.data, timestamp: now });
        return {
          success: true,
          data: { ...response.data, timestamp: now, isStale: false } as T,
          status: response.status,
        };
      }
      return this.getCachedFallback<T>(cacheKey, now);
    } catch {
      return this.getCachedFallback<T>(cacheKey, now);
    }
  }

  private getCachedFallback<T extends BaseResponse>(cacheKey: string, now: number): ApiResponse<T> {
    const cached = this.cache.get(cacheKey);
    if (cached && now - cached.timestamp < this.expiryMs) {
      return {
        success: true,
        data: { ...(cached.data as object), timestamp: cached.timestamp, isStale: true } as T,
      };
    }

    return {
      success: false,
      data: undefined,
      error: {
        message: 'Backend busy and no recent cache available',
        code: '503',
      } as ApiError,
    };
  }

  clear(): void {
    this.cache.clear();
  }
}
