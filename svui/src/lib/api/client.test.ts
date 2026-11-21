import { describe, expect, it, vi, beforeEach } from 'vitest';
import axios from 'axios';
import {
  ApiClient,
  DEFAULT_COMMAND_MAX_ATTEMPTS,
  DEFAULT_COMMAND_TIMEOUT_MS,
  DEFAULT_COMMAND_WAIT_TIME_MS,
} from './client';
import type { RequestTracker } from './tracking/request-tracker';
import type { ApiResponse } from './types';

vi.mock('axios');

describe('ApiClient', () => {
  const config = { baseUrl: '/api', timeout: 5000 };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('exposes the configured polling budget constants', () => {
    expect(DEFAULT_COMMAND_MAX_ATTEMPTS).toBe(100);
    expect(DEFAULT_COMMAND_WAIT_TIME_MS).toBe(50);
    expect(DEFAULT_COMMAND_TIMEOUT_MS).toBe(5000);
  });

  it('performs basic GET request with normalized response', async () => {
    const mockAxiosInstance = {
      request: vi.fn().mockResolvedValue({ status: 200, data: { version: '1.0.0' } }),
    };
    vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

    const client = new ApiClient(config);
    const result = await client.get<{ version: string }>('get_sw_release_version');

    expect(result).toEqual({
      success: true,
      data: { version: '1.0.0' },
      status: 200,
    });
    expect(mockAxiosInstance.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'GET',
        url: 'get_sw_release_version',
      })
    );
  });

  it('normalizes HTTP status failure', async () => {
    const axiosError = {
      isAxiosError: true,
      name: 'AxiosError',
      message: 'Request failed with status code 500',
      response: {
        status: 500,
        statusText: 'Internal Server Error',
        data: { message: 'Server exploded' },
      },
    };
    vi.mocked(axios.isAxiosError).mockReturnValue(true);
    const mockAxiosInstance = {
      request: vi.fn().mockRejectedValue(axiosError),
    };
    vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

    const client = new ApiClient(config);
    const result = await client.get('faulty');

    expect(result).toEqual({
      success: false,
      error: {
        code: '500',
        message: 'Server exploded',
        details: { message: 'Server exploded' },
      },
      status: 500,
    });
  });

  it('executes reqAndWait command to completion', async () => {
    let callCount = 0;
    const mockAxiosInstance = {
      request: vi.fn().mockImplementation((reqConfig) => {
        if (reqConfig.method === 'POST') {
          return Promise.resolve({ status: 200, data: { done: false, rslt: 0xffff } });
        }
        callCount++;
        if (callCount === 1) {
          return Promise.resolve({ status: 200, data: { done: false, rslt: 0xffff } });
        }
        return Promise.resolve({ status: 200, data: { done: true, rslt: 0 } });
      }),
    };
    vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

    const client = new ApiClient(config);
    const result = await client.reqAndWait<{ done: boolean; rslt: number }>(
      'axis_move_pos',
      { axs_idx: 1, end_pos: 100 },
      { waitTime: 0 }
    );

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ done: true, rslt: 0 });
    // First call POST, second call GET poll 1 (not done), third call GET poll 2 (done)
    expect(mockAxiosInstance.request).toHaveBeenCalledTimes(3);
    const postCall = mockAxiosInstance.request.mock.calls[0][0];
    expect(postCall.method).toBe('POST');
    expect(postCall.url).toBe('axis_move_pos');
    expect(postCall.data).toMatchObject({
      axs_idx: 1,
      end_pos: 100,
      rslt: 0xffff,
      done: false,
      cmd_idx: expect.any(Number),
    });
  });

  it('returns hardware failure when reqAndWait completes with nonzero rslt', async () => {
    const mockAxiosInstance = {
      request: vi.fn().mockImplementation((reqConfig) => {
        if (reqConfig.method === 'POST') {
          return Promise.resolve({ status: 200, data: { done: false, rslt: 0xffff } });
        }
        return Promise.resolve({ status: 200, data: { done: true, rslt: 0x12 } });
      }),
    };
    vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

    const client = new ApiClient(config);
    const result = await client.reqAndWait(
      'axis_quick_stop',
      { axs_idx: 0 },
      { waitTime: 0 }
    );

    expect(result).toEqual({
      success: false,
      error: {
        code: '0x12',
        message: 'Command axis_quick_stop failed with error code 0x12',
        details: { done: true, rslt: 0x12 },
      },
      status: 200,
    });
  });

  it('tracks a command as a single logical operation without tracking each poll', async () => {
    let pollCount = 0;
    const mockAxiosInstance = {
      request: vi.fn().mockImplementation((reqConfig) => {
        if (reqConfig.method === 'POST') {
          return Promise.resolve({ status: 200, data: { done: false, rslt: 0xffff } });
        }
        pollCount++;
        return Promise.resolve({ status: 200, data: { done: pollCount >= 2, rslt: 0 } });
      }),
    };
    vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

    const trackerTrackSpy = vi.fn().mockImplementation((metadata, operation) => {
      const abort = new AbortController();
      return operation(abort.signal);
    });

    const mockTracker: RequestTracker = {
      track: trackerTrackSpy,
    };

    const client = new ApiClient(config, mockTracker);
    const result = await client.reqAndWait(
      'axis_move_home',
      { axs_idx: 1 },
      { waitTime: 0 }
    );

    expect(result.success).toBe(true);
    // Tracker track was called exactly ONCE for the whole command
    expect(trackerTrackSpy).toHaveBeenCalledTimes(1);
    expect(trackerTrackSpy).toHaveBeenCalledWith(
      { method: 'POST', endpoint: 'axis_move_home', requestData: { axs_idx: 1 } },
      expect.any(Function)
    );
    // Internal HTTP requests were 1 POST + 2 GET polls = 3
    expect(mockAxiosInstance.request).toHaveBeenCalledTimes(3);
  });

  it('cancels polling when abort signal is triggered', async () => {
    const mockAxiosInstance = {
      request: vi.fn().mockResolvedValue({ status: 200, data: { done: false, rslt: 0xffff } }),
    };
    vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

    const client = new ApiClient(config);
    const controller = new AbortController();
    const promise = client.reqAndWait(
      'axis_move_pos',
      { axs_idx: 1, end_pos: 10 },
      { waitTime: 10000, signal: controller.signal }
    );

    setTimeout(() => controller.abort(), 10);
    const result = await promise;

    expect(result).toMatchObject({
      success: false,
      error: { code: 'CANCELLED' },
    });
  });

  it('ensures reqAndWait poll GET requests pass no body and forward custom options', async () => {
    const mockAxiosInstance = {
      request: vi.fn().mockImplementation((reqConfig) => {
        if (reqConfig.method === 'POST') {
          return Promise.resolve({ status: 200, data: { done: false, rslt: 0xffff } });
        }
        return Promise.resolve({ status: 200, data: { done: true, rslt: 0 } });
      }),
    };
    vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

    const client = new ApiClient(config);
    const result = await client.reqAndWait(
      'axis_move_pos',
      { axs_idx: 1 },
      {
        waitTime: 0,
        headers: { 'X-Custom-Header': 'custom-val' },
        timeout: 2500,
      }
    );

    expect(result.success).toBe(true);
    expect(mockAxiosInstance.request).toHaveBeenCalledTimes(2);

    const postCall = mockAxiosInstance.request.mock.calls[0][0];
    expect(postCall.method).toBe('POST');
    expect(postCall.data).toBeDefined();
    expect(postCall.headers).toEqual({ 'X-Custom-Header': 'custom-val' });
    expect(postCall.timeout).toBe(2500);

    const getCall = mockAxiosInstance.request.mock.calls[1][0];
    expect(getCall.method).toBe('GET');
    expect(getCall.data).toBeUndefined();
    expect(getCall.headers).toEqual({ 'X-Custom-Header': 'custom-val' });
    expect(getCall.timeout).toBe(2500);
  });

  it('aborts immediately when signal is cancelled during an in-flight poll GET request', async () => {
    const controller = new AbortController();
    let pollGetRequested = false;

    const mockAxiosInstance = {
      request: vi.fn().mockImplementation((reqConfig) => {
        if (reqConfig.method === 'POST') {
          return Promise.resolve({ status: 200, data: { done: false, rslt: 0xffff } });
        }
        pollGetRequested = true;
        return new Promise((_, reject) => {
          reqConfig.signal?.addEventListener(
            'abort',
            () => {
              const err = new Error('canceled');
              (err as any).name = 'CanceledError';
              (err as any).code = 'ERR_CANCELED';
              (err as any).isAxiosError = true;
              reject(err);
            },
            { once: true }
          );
        });
      }),
    };
    vi.mocked(axios.isAxiosError).mockImplementation((err: any) => err?.isAxiosError === true);
    vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

    const client = new ApiClient(config);
    const promise = client.reqAndWait(
      'axis_move_pos',
      { axs_idx: 1 },
      { waitTime: 0, signal: controller.signal }
    );

    while (!pollGetRequested) {
      await new Promise((r) => setTimeout(r, 1));
    }
    controller.abort();

    const result = await promise;
    expect(result).toEqual({
      success: false,
      error: { code: 'CANCELLED', message: 'Request was cancelled' },
      status: undefined,
    });
    expect(mockAxiosInstance.request).toHaveBeenCalledTimes(2);
  });

  it('sends falsy bodies for body-bearing methods and maps options', async () => {
    const mockAxiosInstance = {
      request: vi.fn().mockResolvedValue({ status: 200, data: { ok: true } }),
    };
    vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

    const client = new ApiClient(config);
    const response = await client.request<boolean>('PUT', 'setting', false, {
      timeout: 100,
      params: { source: 'test' },
    });

    expect(response).toEqual({ success: true, data: { ok: true }, status: 200 });
    expect(mockAxiosInstance.request).toHaveBeenCalledWith({
      method: 'PUT',
      url: 'setting',
      timeout: 100,
      params: { source: 'test' },
      data: false,
    });
  });

  it('rejects invalid options and pre-aborted signal before making reqAndWait request', async () => {
    const mockAxiosInstance = {
      request: vi.fn(),
    };
    vi.mocked(axios.create).mockReturnValue(mockAxiosInstance as any);

    const client = new ApiClient(config);

    await expect(
      client.reqAndWait('axis_move_pos', { axs_idx: 1 }, { maxAttempts: 0 })
    ).resolves.toMatchObject({
      success: false,
      error: { code: 'INVALID_OPTIONS' },
    });

    await expect(
      client.reqAndWait('axis_move_pos', { axs_idx: 1 }, { waitTime: -5 })
    ).resolves.toMatchObject({
      success: false,
      error: { code: 'INVALID_OPTIONS' },
    });

    const controller = new AbortController();
    controller.abort();
    await expect(
      client.reqAndWait('axis_move_pos', { axs_idx: 1 }, { signal: controller.signal })
    ).resolves.toMatchObject({
      success: false,
      error: { code: 'CANCELLED' },
    });

    expect(mockAxiosInstance.request).not.toHaveBeenCalled();
  });
});
