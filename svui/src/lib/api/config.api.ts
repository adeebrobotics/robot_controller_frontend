import type { ApiResponse, ConfigSaveData } from './types';
import type { BaseApi } from './base';

/**
 * Config API
 * Direct endpoints for loading, saving, and querying controller configuration files.
 */
export class ConfigApi {
  constructor(protected http: BaseApi) {}

  /**
   * Fetch the active configuration from the controller
   */
  async getConfig(): Promise<ApiResponse<any>> {
    return this.http.get<any>('get_config');
  }

  /**
   * Save configuration to the controller backend
   * @param config - Complete configuration object
   * @param fileName - Optional filename (empty string = default active file)
   */
  async saveConfig(config: unknown, fileName: string = ''): Promise<ApiResponse<ConfigSaveData>> {
    const payload: ConfigSaveData = {
      rslt: 0,
      done: false,
      config,
      file_name: fileName,
    };
    return this.http.post<ConfigSaveData>('save_config', payload);
  }

  /**
   * List all available configuration files on the controller
   */
  async getConfigFiles(): Promise<ApiResponse<{ rslt: number; done: boolean; files: string[] }>> {
    return this.http.get<{ rslt: number; done: boolean; files: string[] }>('get_config_files');
  }
}
