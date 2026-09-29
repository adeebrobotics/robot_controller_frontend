import { describe, expect, it, vi } from 'vitest';
import type { ApiResponse, BaseResponse } from './types';
import type { HttpApi } from './base/types';
import type { RobotApi } from './robot-api-client';
import { ServerApi } from './server';

describe('ServerApi composition', () => {
  it('delegates endpoint calls to domain clients without inheriting transport operations', async () => {
    const commandResponse: ApiResponse<BaseResponse> = {
      success: true,
      data: { rslt: 0, done: true },
      status: 200,
    };
    const controller = {
      config: { baseUrl: '/api', timeout: 5000 },
      request: vi.fn(),
      get: vi.fn(),
      post: vi.fn(),
      reqAndWait: vi.fn().mockResolvedValue(commandResponse),
    } as unknown as RobotApi;
    const http = controller as unknown as HttpApi;
    const server = new ServerApi({ http, controller });

    await expect(server.axisServoOn(2)).resolves.toBe(commandResponse);
    expect(controller.reqAndWait).toHaveBeenCalledWith('axis_servo_on', expect.objectContaining({ axs_idx: 2 }));
    expect(Object.getPrototypeOf(ServerApi.prototype)).toBe(Object.prototype);
    expect(server).not.toHaveProperty('request');
  });
});
