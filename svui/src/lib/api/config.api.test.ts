import { describe, expect, it, vi } from 'vitest';
import type { ApiResponse } from './types';
import type { RobotApi } from './client';
import type { Config } from '$lib/types/config.types';
import { ConfigApi } from './config.api';

function createConfigApi() {
  const get = vi.fn();
  const post = vi.fn();
  const http = {
    config: { baseUrl: '/api', timeout: 5000 },
    request: vi.fn(),
    get,
    post,
    reqAndWait: vi.fn(),
  } as unknown as RobotApi;

  return { api: new ConfigApi(http), get, post };
}

describe('ConfigApi backend contract', () => {
  it('loads configuration from the backend route', async () => {
    const response: ApiResponse<Config> = {
      success: true,
      data: { axes: [] } as unknown as Config,
      status: 200,
    };
    const { api, get } = createConfigApi();
    get.mockResolvedValue(response);

    await expect(api.getConfig()).resolves.toBe(response);
    expect(get).toHaveBeenCalledWith('get_config');
  });

  it('disables transport timeout when reading or activating a configuration', async () => {
    const { api, get, post } = createConfigApi();
    get.mockResolvedValue({ success: true, data: { config: { axes: [] }, file_name: 'test.yml' } });
    post.mockResolvedValue({ success: true, data: { config: { axes: [] }, file_name: 'test.yml' } });

    await api.readConfig('test.yml');
    await api.loadConfig('test.yml');

    expect(get).toHaveBeenCalledWith('read_config/test.yml', { timeout: 0 });
    expect(post).toHaveBeenCalledWith('load_config/test.yml', undefined, { timeout: 0 });
  });

  it('sends only ConfigSaveData fields to the save route', async () => {
    const config = { axes: [{ min_pos: -90, max_pos: 90 }] } as unknown as Config;
    const response: ApiResponse<unknown> = { success: true, data: 'config saved', status: 200 };
    const { api, post } = createConfigApi();
    post.mockResolvedValue(response);

    await expect(api.saveConfig(config, 'test_config.yml')).resolves.toBe(response);
    expect(post).toHaveBeenCalledWith('save_config', {
      config,
      file_name: 'test_config.yml',
    });
  });

  it('uses an empty filename when overwriting the active config', async () => {
    const config = { axes: [] } as unknown as Config;
    const { api, post } = createConfigApi();
    post.mockResolvedValue({ success: true, data: 'config saved', status: 200 });

    await api.saveConfig(config);

    expect(post).toHaveBeenCalledWith('save_config', { config, file_name: '' });
  });

  it('lists configuration filenames from the backend route', async () => {
    const response: ApiResponse<string[]> = {
      success: true,
      data: ['delta_config.yml'],
      status: 200,
    };
    const { api, get } = createConfigApi();
    get.mockResolvedValue(response);

    await expect(api.getConfigFiles()).resolves.toBe(response);
    expect(get).toHaveBeenCalledWith('get_config_files');
  });
});
