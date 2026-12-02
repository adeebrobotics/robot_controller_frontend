import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RobotApi } from './client';
import { SystemApi } from './system.api';
import { DEFAULT_UI_CONFIG } from '$lib/config/ui-config.defaults';
import { setUiConfig } from '$lib/stores/system/ui-config.svelte';

describe('SystemApi EtherCAT read timeouts', () => {
  beforeEach(() => {
    setUiConfig({
      ...DEFAULT_UI_CONFIG,
      commandTimeouts: {
        ...DEFAULT_UI_CONFIG.commandTimeouts,
        ethercatReadTimeoutMs: 2500
      }
    });
  });

  it('applies the configured timeout to CoE reads, metadata reads, and uncached object-info reads', async () => {
    const successResponse = { success: true, data: {}, status: 200 };
    const reqAndWait = vi.fn().mockResolvedValue(successResponse);
    const get = vi.fn().mockResolvedValue(successResponse);
    const api = new SystemApi({ reqAndWait, get } as unknown as RobotApi);

    await api.coeReadU16(1, 0x1000, 0);
    await api.getNumberOfCoeObjects(1);
    await api.getCoeObjectInfoInst(1, 0x1000, 0);

    expect({ ...reqAndWait.mock.calls[0][2] }).toMatchObject({ timeout: 2500 });
    expect({ ...reqAndWait.mock.calls[1][2] }).toMatchObject({ timeout: 2500 });
    expect(get).toHaveBeenCalledWith('get_coe_object_info_inst/1/4096/0', { timeout: 2500 });
  });
});
