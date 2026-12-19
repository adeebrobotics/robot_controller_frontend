import type { ApiResponse } from './types';
import type { RobotApi } from './client';

export class ScriptsApi {
  constructor(private readonly http: RobotApi) {}
  /** Lists Python files in the controller's static/pymodules directory. */
  list(): Promise<ApiResponse<string[]>> { return this.http.get('get_python_scripts'); }
  /** Reads the UTF-8 source of a named Python script from static/pymodules. */
  read(fileName: string): Promise<ApiResponse<string>> {
    return this.http.get<string>(`read_python_script/${encodeURIComponent(fileName)}`, { timeout: 0 });
  }
  /** Writes/replaces a Python script in static/pymodules using its filename and source code. */
  save(fileName: string, code: string): Promise<ApiResponse<unknown>> {
    return this.http.post('save_python_script', { file_name: fileName, code });
  }
}
