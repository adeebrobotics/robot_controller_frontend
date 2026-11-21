import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getServerInstance } from './api-runtime';
import { systemService } from './system.service';

vi.mock('./api-runtime', () => ({
  getServerInstance: vi.fn(),
}));
vi.mock('$lib/utils/logger', () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

const systemApi = {
  emergencyStop: vi.fn(),
  getNumberOfCoeObjects: vi.fn(),
  getCoeObjectInfoInst: vi.fn(),
  coeRead: vi.fn(),
  coeWrite: vi.fn(),
};

describe('SystemService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getServerInstance).mockReturnValue({ system: systemApi } as any);
  });

  it('dispatches emergency stop through the system API and validates completion', async () => {
    systemApi.emergencyStop.mockResolvedValue({
      success: true,
      data: { done: true, rslt: 0 },
    });

    await expect(systemService.emergencyStop()).resolves.toEqual({
      success: true,
      data: undefined,
    });
    expect(systemApi.emergencyStop).toHaveBeenCalledOnce();
  });

  it('returns emergency-stop API failures to the caller', async () => {
    systemApi.emergencyStop.mockResolvedValue({
      success: false,
      error: { code: 'NETWORK', message: 'Controller unavailable' },
    });

    await expect(systemService.emergencyStop()).resolves.toMatchObject({
      success: false,
      error: 'Controller unavailable',
    });
  });

  it('routes CoE reads through the system API and returns normalized data', async () => {
    const data = { done: true, rslt: 0, val: 42 };
    systemApi.coeRead.mockResolvedValue({ success: true, data });

    await expect(systemService.readCoeValue(2, 0x6041, 0, 16)).resolves.toEqual({
      success: true,
      data,
    });
    expect(systemApi.coeRead).toHaveBeenCalledWith(2, 0x6041, 0, 16);
  });

  it('turns unsuccessful CoE command results into service failures', async () => {
    systemApi.coeWrite.mockResolvedValue({
      success: true,
      data: { done: true, rslt: 0x0601, val: 1 },
    });

    await expect(systemService.writeCoeValue(2, 0x6040, 0, 1, 16)).resolves.toMatchObject({
      success: false,
      error: 'Failed to write CoE value',
    });
  });
});
