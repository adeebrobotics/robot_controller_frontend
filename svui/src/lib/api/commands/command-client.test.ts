import { describe, expect, it, vi } from 'vitest';
import type { ApiResponse, AxisMovePosData, AxisMoveRelData, BaseResponse } from '../types';
import type { HttpApi } from '../base/types';
import type { CommandApi } from '../robot-api-client';
import {
  CommandClient,
  DEFAULT_COMMAND_MAX_ATTEMPTS,
  DEFAULT_COMMAND_TIMEOUT_MS,
  DEFAULT_COMMAND_WAIT_TIME_MS,
} from './command-client';

const config = { baseUrl: '/api', timeout: 5000 };

const verifyEndpointContracts = (api: CommandApi) => {
  const response: Promise<ApiResponse<AxisMovePosData>> = api.reqAndWait('axis_move_pos', {
    axs_idx: 1,
    end_pos: 4,
  });
  void response;

  // @ts-expect-error An axis position command cannot take a group request.
  api.reqAndWait('axis_move_pos', { grp_idx: 1, end_pos: 4 });

  // @ts-expect-error The response type is derived from the endpoint.
  api.reqAndWait<AxisMoveRelData>('axis_move_pos', { axs_idx: 1, end_pos: 4 });
};

void verifyEndpointContracts;

function response<T>(data: T): ApiResponse<T> {
  return { success: true, data, status: 200 };
}

function createHttpApi(polls: ApiResponse<BaseResponse>[]): HttpApi {
  return {
    config,
    request: vi.fn(),
    post: vi.fn().mockResolvedValue(response({ done: false, rslt: 0xffff })),
    get: vi.fn().mockImplementation(() => Promise.resolve(polls.shift())),
  };
}

describe('CommandClient', () => {
  it('uses a default polling budget of 40 × 50 ms', () => {
    expect(DEFAULT_COMMAND_MAX_ATTEMPTS).toBe(40);
    expect(DEFAULT_COMMAND_WAIT_TIME_MS).toBe(50);
    expect(DEFAULT_COMMAND_TIMEOUT_MS).toBe(2000);
  });

  it('sends a command and polls until successful completion', async () => {
    const http = createHttpApi([response({ done: true, rslt: 0 })]);
    const client = new CommandClient(http);

    const result = await client.execute('axis_move_pos', { axs_idx: 2, end_pos: 10 }, { waitTime: 0 });

    expect(result).toEqual({ success: true, data: { done: true, rslt: 0 }, status: 200 });
    expect(http.post).toHaveBeenCalledWith(
      'axis_move_pos',
      expect.objectContaining({ axs_idx: 2, cmd_idx: expect.any(Number), rslt: 0xffff, done: false }),
      { signal: undefined }
    );
    const cmdIdx = (http.post as ReturnType<typeof vi.fn>).mock.calls[0][1].cmd_idx;
    expect(http.get).toHaveBeenCalledWith(`axis_move_pos/${cmdIdx}`, { signal: undefined });
  });

  it('returns a hardware error when the command finishes unsuccessfully', async () => {
    const http = createHttpApi([response({ done: true, rslt: 5 })]);
    const client = new CommandClient(http);

    await expect(
      client.execute('axis_move_pos', { axs_idx: 2, end_pos: 10 }, { waitTime: 0 })
    ).resolves.toMatchObject({
      success: false,
      error: { code: '0x5', message: expect.stringContaining('axis_move_pos') },
      status: 200,
    });
  });

  it('returns a timeout result when no poll completes', async () => {
    const http = createHttpApi([response({ done: false, rslt: 0xffff })]);
    const client = new CommandClient(http);

    await expect(
      client.execute('axis_move_pos', { axs_idx: 2, end_pos: 10 }, { maxAttempts: 1, waitTime: 0 })
    ).resolves.toMatchObject({ success: false, error: { code: 'TIMEOUT' }, status: 408 });
  });

  it('cancels the polling delay when its signal is aborted', async () => {
    const http = createHttpApi([]);
    const client = new CommandClient(http);
    const controller = new AbortController();
    const operation = client.execute('axis_move_pos', { axs_idx: 2, end_pos: 10 }, {
      waitTime: 10000,
      signal: controller.signal,
    });
    setTimeout(() => controller.abort(), 0);

    await expect(operation).resolves.toMatchObject({
      success: false,
      error: { code: 'CANCELLED' },
    });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('rejects invalid options and an already-aborted signal before making a request', async () => {
    const http = createHttpApi([]);
    const client = new CommandClient(http);

    await expect(
      client.execute('axis_move_pos', { axs_idx: 2, end_pos: 10 }, { maxAttempts: 0 })
    ).resolves.toMatchObject({
      success: false,
      error: { code: 'INVALID_OPTIONS' },
    });

    const controller = new AbortController();
    controller.abort();
    await expect(
      client.execute('axis_move_pos', { axs_idx: 2, end_pos: 10 }, { signal: controller.signal })
    ).resolves.toMatchObject({
      success: false,
      error: { code: 'CANCELLED' },
    });
    expect(http.post).not.toHaveBeenCalled();
  });
});
