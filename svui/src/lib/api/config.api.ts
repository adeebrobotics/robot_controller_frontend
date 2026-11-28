import type { ApiResponse, ConfigSaveData } from './types';
import type { RobotApi } from './client';
import type { Controller } from '$lib/types/controller.types';
import type { ConfigFileData } from '$lib/types/controller.types';


const CONFIG_LOAD_TIMEOUT_MS = 15_000;

/**
 * Config API
 * Direct endpoints for loading, saving, and querying controller configuration files.
 */
export class ConfigApi {
  constructor(protected http: RobotApi) {}

 /** Fetch the active configuration from the controller */
  async getConfig(): Promise<ApiResponse<Controller>> {
    const response = await this.http.get<ConfigFileData>('get_config');

    if (!response.success) {
      return response;
    }

    return {
      ...response,
      data: response.data.config!
    };
  }

  /** Read a named configuration file without making it active. */
  async readConfig(fileName: string): Promise<ApiResponse<ConfigFileData>> {
    return this.http.get<ConfigFileData>(`read_config/${encodeURIComponent(fileName)}`, {
      timeout: CONFIG_LOAD_TIMEOUT_MS,
    });
  }

  /** Make a named configuration the backend's active configuration. */
  async loadConfig(fileName: string): Promise<ApiResponse<ConfigFileData>> {
    return this.http.post<ConfigFileData>(`load_config/${encodeURIComponent(fileName)}`, undefined, {
      timeout: CONFIG_LOAD_TIMEOUT_MS,
    });
  }

  /**
   * Save configuration to the controller backend
   * @param config - Complete configuration object
   * @param fileName - Optional filename (empty string = default active startup config)
   */
  async saveConfig(config: Controller, fileName: string = ''): Promise<ApiResponse<unknown>> {
    const payload: ConfigSaveData = {
      config,
      file_name: fileName,
    };
    return this.http.post<unknown>('save_config', payload);
  }

  /** List all available configuration files on the controller */
  async getConfigFiles(): Promise<ApiResponse<string[]>> {
    return this.http.get<string[]>('get_config_files');
  }
}
