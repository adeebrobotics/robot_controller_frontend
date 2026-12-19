import type { ApiResponse, ConfigSaveData } from './types';
import type { RobotApi } from './client';
import type { Config } from '$lib/types/config.types';
import type { ConfigFileData } from './types';


/**
 * Config API
 * Direct endpoints for loading, saving, and querying controller configuration files.
 */
export class ConfigApi {
  constructor(protected http: RobotApi) {}

  /** Fetches the active in-memory configuration in user units (degrees/mm), plus its active filename. */
  async getConfig(): Promise<ApiResponse<ConfigFileData | Config>> {
    return this.http.get<ConfigFileData | Config>('get_config');
  }

  /** Reads a named YAML file in user units without changing the active configuration or startup file path. */
  async readConfig(fileName: string): Promise<ApiResponse<ConfigFileData>> {
    return this.http.get<ConfigFileData>(`read_config/${encodeURIComponent(fileName)}`, {
      timeout: 0,
    });
  }

  /** Loads a named YAML file, activates it in memory, and makes it the startup configuration file. */
  async loadConfig(fileName: string): Promise<ApiResponse<ConfigFileData>> {
    return this.http.post<ConfigFileData>(`load_config/${encodeURIComponent(fileName)}`, undefined, {
      timeout: 0,
    });
  }

  /**
   * Converts and replaces the active configuration, then writes YAML to the startup path or named config file.
   * @param config - Complete configuration object
   * @param fileName - Optional filename (empty string = default active startup config)
   */
  async saveConfig(config: Config, fileName: string = ''): Promise<ApiResponse<unknown>> {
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
