import { describe, it, expect, vi, beforeEach } from 'vitest';
if (typeof window === 'undefined') {
  (globalThis as any).window = globalThis;
}
import './server';
import { BaseApi } from './base';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { apiStore } from '$lib/stores/system/api.svelte';

describe('BaseApi Error Handling', () => {
  let api: BaseApi;

  beforeEach(() => {
    api = new BaseApi({ baseUrl: 'http://localhost:55000', timeout: 5000 });
  });

  it('correctly normalizes Axios server error (status 404/500)', () => {
    const mockAxiosError = {
      isAxiosError: true,
      name: 'AxiosError',
      message: 'Request failed with status code 404',
      response: {
        status: 404,
        statusText: 'Not Found',
        data: { message: 'Entity not found', detail: 'Axis 4 does not exist' },
        headers: {},
        config: {} as InternalAxiosRequestConfig
      }
    } as unknown as AxiosError;

    const result = api.handleError(mockAxiosError);
    expect(result.code).toBe('404');
    expect(result.message).toBe('Entity not found');
    expect(result.details).toEqual({ message: 'Entity not found', detail: 'Axis 4 does not exist' });
  });

  it('correctly normalizes Axios network error (no response)', () => {
    const mockAxiosError = {
      isAxiosError: true,
      name: 'AxiosError',
      message: 'Network Error',
      request: { readyState: 4 },
      response: undefined
    } as unknown as AxiosError;

    const result = api.handleError(mockAxiosError);
    expect(result.code).toBe('NETWORK_ERROR');
    expect(result.message).toBe('Network Error');
    expect(result.details).toBeDefined();
  });

  it('correctly normalizes Axios request setup error', () => {
    const mockAxiosError = {
      isAxiosError: true,
      name: 'AxiosError',
      message: 'Invalid URL',
      request: undefined,
      response: undefined
    } as unknown as AxiosError;

    const result = api.handleError(mockAxiosError);
    expect(result.code).toBe('REQUEST_ERROR');
    expect(result.message).toBe('Invalid URL');
  });

  it('is idempotent when an ApiError is passed (does NOT double-normalize to REQUEST_ERROR)', () => {
    const existingApiError = {
      code: '500',
      message: 'Internal Server Error',
      details: { info: 'db crash' }
    };

    const result = api.handleError(existingApiError);
    expect(result.code).toBe('500');
    expect(result.message).toBe('Internal Server Error');
    expect(result.details).toEqual({ info: 'db crash' });
  });

  it('preserves HTTP status code and does not overwrite with REQUEST_ERROR on live backend 500 error', async () => {
    const failRequestSpy = vi.spyOn(apiStore, 'failRequest');
    const mock500Error = {
      name: 'AxiosError',
      message: 'Request failed with status code 500',
      isAxiosError: true,
      response: {
        status: 500,
        statusText: 'Internal Server Error',
        data: { message: 'Server error' }
      }
    };
    vi.spyOn((api as any).axiosInstance, 'request').mockRejectedValueOnce(mock500Error);

    const response = await api.get('get_sw_release_version');

    expect(response.success).toBe(false);
    expect(response.error).toBeDefined();
    expect(response.error?.code).toBe('500');
    expect(response.error?.code).not.toBe('REQUEST_ERROR');

    expect(failRequestSpy).toHaveBeenCalled();
    const lastCall = failRequestSpy.mock.calls[failRequestSpy.mock.calls.length - 1];
    expect(lastCall[1].status).toBe(500);
    expect(lastCall[1].error.code).toBe('500');
  });
});
