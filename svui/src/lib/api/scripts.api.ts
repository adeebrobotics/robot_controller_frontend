import type { ApiResponse } from './types';
import type { RobotApi } from './client';

export class ScriptsApi {
  constructor(private readonly http: RobotApi) {}
  list(): Promise<ApiResponse<string[]>> { return this.http.get('get_python_scripts'); }
  read(fileName: string): Promise<ApiResponse<string>> {
    return this.http.get<string>(`read_python_script/${encodeURIComponent(fileName)}`, { timeout: 0 });
  }
  save(fileName: string, code: string): Promise<ApiResponse<unknown>> {
    return this.http.post('save_python_script', { file_name: fileName, code });
  }
}
