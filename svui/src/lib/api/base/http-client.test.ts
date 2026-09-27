import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AxiosInstance, AxiosResponse } from 'axios';
import { HttpApiClient } from './http-client';

describe('HttpApiClient', () => {
  let client: HttpApiClient;
  let request: any;

  beforeEach(() => {
    client = new HttpApiClient({ baseUrl: '/api', timeout: 5000 });
    request = vi.spyOn((client as unknown as { axios: AxiosInstance }).axios, 'request');
    request.mockResolvedValue({
      status: 200,
      data: { ok: true },
    } as AxiosResponse);
  });

  it('sends falsy bodies for body-bearing methods and maps explicit transport options', async () => {
    const response = await client.request<boolean>('PUT', 'setting', false, {
      timeout: 100,
      params: { source: 'test' },
    });

    expect(response).toEqual({ success: true, data: { ok: true }, status: 200 });
    expect(request).toHaveBeenCalledWith({
      method: 'PUT',
      url: 'setting',
      timeout: 100,
      params: { source: 'test' },
      data: false,
    });
  });

  it('returns a normalized error result when the transport rejects', async () => {
    request.mockRejectedValueOnce({
      isAxiosError: true,
      message: 'Unavailable',
      response: { status: 503, statusText: 'Unavailable', data: {} },
    });

    await expect(client.get('status')).resolves.toEqual({
      success: false,
      error: { code: '503', message: 'Unavailable', details: {} },
      status: 503,
    });
  });
});
