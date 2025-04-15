import axios, { type AxiosInstance, AxiosError } from 'axios';
import type { Axis, Camera, Conveyor, Group, Part, Controller } from '../stores/controller';
import { sampleController } from '../stores/controller';
import { ApiError } from './types';
import type { ApiResponse } from './types';

class ARCApi {
  private _baseUrl: string;
  private ax: AxiosInstance;
  private _simulationMode: boolean = true;

  constructor(ip: string, port: number, timeout: number = 1000, simulationMode: boolean = false) {
    this._simulationMode = simulationMode;
    this._baseUrl = `http://${ip}:${port}`;
    this.ax = axios.create({baseURL: this._baseUrl, timeout: timeout});
  }

  set simulationMode(val: boolean) {
    this._simulationMode = val;
  }

  get simulationMode(): boolean {
    return this._simulationMode;
  }

  get baseUrl(): string {
    return this._baseUrl;
  }

  /**
   * Handle API errors in a consistent way
   */
  private handleApiError(method: string, endpoint: string, error: any): never {
    const isAxiosError = error instanceof AxiosError;
    const status = isAxiosError && error.response ? error.response.status : 500;
    const message = isAxiosError && error.response?.data?.message 
      ? error.response.data.message 
      : error.message || 'Unknown error';
    const errors = isAxiosError && error.response?.data?.errors;
    
    console.error(`API ${method} ${endpoint} failed:`, error);
    throw new ApiError(message, status, errors);
  }

  /**
   * Get simulation data for endpoints when in simulation mode
   */
  private getSimulationData<T>(endpoint: string): T {
    // Return appropriate simulation data based on endpoint
    if (endpoint === 'get_config') {
      return sampleController as unknown as T;
    }
    
    if (endpoint.startsWith('axes/')) {
      const parts = endpoint.split('/');
      if (parts.length > 1 && parts[1]) {
        const idx = parseInt(parts[1]);
        if (!isNaN(idx) && idx >= 0 && idx < sampleController.axes.length) {
          return sampleController.axes[idx] as unknown as T;
        }
      }
      return sampleController.axes as unknown as T;
    }
    
    if (endpoint.startsWith('groups/')) {
      const parts = endpoint.split('/');
      if (parts.length > 1 && parts[1]) {
        const idx = parseInt(parts[1]);
        if (!isNaN(idx) && idx >= 0 && idx < sampleController.groups.length) {
          return sampleController.groups[idx] as unknown as T;
        }
      }
      return sampleController.groups as unknown as T;
    }
    
    if (endpoint.startsWith('cameras/')) {
      const parts = endpoint.split('/');
      if (parts.length > 1 && parts[1]) {
        const idx = parseInt(parts[1]);
        if (!isNaN(idx) && idx >= 0 && idx < sampleController.cameras.length) {
          return sampleController.cameras[idx] as unknown as T;
        }
      }
      return sampleController.cameras as unknown as T;
    }
    
    if (endpoint.startsWith('conveyors/')) {
      const parts = endpoint.split('/');
      if (parts.length > 1 && parts[1]) {
        const idx = parseInt(parts[1]);
        if (!isNaN(idx) && idx >= 0 && idx < sampleController.conveyors.length) {
          return sampleController.conveyors[idx] as unknown as T;
        }
      }
      return sampleController.conveyors as unknown as T;
    }
    
    if (endpoint.startsWith('parts/')) {
      const parts = endpoint.split('/');
      if (parts.length > 1 && parts[1]) {
        const idx = parseInt(parts[1]);
        if (!isNaN(idx) && idx >= 0 && idx < sampleController.parts.length) {
          return sampleController.parts[idx] as unknown as T;
        }
      }
      return sampleController.parts as unknown as T;
    }
    
    // For other endpoints, return a successful response
    return { success: true } as unknown as T;
  }

  /**
   * Process simulation data for POST requests
   */
  private processSimulationData<T>(endpoint: string, data: any): ApiResponse<T> {
    // For now, just return success
    return {
      success: true,
      message: 'Operation successful (simulation)',
      data: data as unknown as T
    };
  }

  /**
   * Enhanced getData method with better typing and error handling
   */
  private async getData<T>(endpoint: string): Promise<T> {
    if (this._simulationMode) {
      return this.getSimulationData<T>(endpoint);
    }
    
    try {
      const response = await this.ax.get<T>(`${this.baseUrl}/${endpoint}`);
      return response.data;
    } catch (error) {
      return this.handleApiError('GET', endpoint, error);
    }
  }

  /**
   * Enhanced postData method with better typing and error handling
   */
  private async postData<T>(endpoint: string, data: any = {}): Promise<ApiResponse<T>> {
    if (this._simulationMode) {
      return this.processSimulationData<T>(endpoint, data);
    }
    
    try {
      const response = await this.ax.post<ApiResponse<T>>(`${this._baseUrl}/${endpoint}`, data, {
        headers: {
          'Content-Type': 'application/json'
        }
      });
      return response.data;
    } catch (error) {
      return this.handleApiError('POST', endpoint, error);
    }
  }

  /**
   * Request and wait for completion
   */
  async reqAndWait<T>(endpoint: string, data: any = {}): Promise<ApiResponse<T>> {
    const postres = await this.postData<T>(endpoint, data);
    if (this._simulationMode) {
      return postres;
    }
    
    while (true) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      const getres = await this.getData<{done: boolean} & T>(endpoint);
      if (getres.done) {
        return {
          success: true,
          data: getres as T
        };
      }
    }
  }

  /**
   * Connect to the API
   */
  async connect(): Promise<boolean> {
    if (this._simulationMode) {
      return true;
    }
    
    try {
      await this.ax.get('/');
      return true;
    } catch (error) {
      console.error('Error connecting to API:', error);
      return false;
    }
  }

  /**
   * Validate controller configuration
   */
  private validateConfig(config: Controller): void {
    const errors: { field: string; message: string }[] = [];
    
    // Basic validation
    if (!config.ethernet) {
      errors.push({ field: 'ethernet', message: 'Ethernet configuration is required' });
    }
    
    if (!config.ethercat) {
      errors.push({ field: 'ethercat', message: 'EtherCAT configuration is required' });
    } else {
      if (config.ethercat.cycle_time <= 0) {
        errors.push({ field: 'ethercat.cycle_time', message: 'Cycle time must be positive' });
      }
      if (config.ethercat.shift_time < 0) {
        errors.push({ field: 'ethercat.shift_time', message: 'Shift time cannot be negative' });
      }
    }
    
    // Add more validation as needed
    
    if (errors.length > 0) {
      throw new ApiError('Configuration validation failed', 400, errors);
    }
  }

  /**
   * Get the controller configuration
   */
  async getConfig(): Promise<Controller> {
    console.log('getConfig');
    if (this._simulationMode) {
      return sampleController;
    }
    
    try {
      const response = await this.ax.get<Controller>('/get_config');
      console.log('getConfig response', response.data);
      return response.data;
    } catch (error) {
      return this.handleApiError('GET', 'get_config', error);
    }
  }

  /**
   * Set the controller configuration
   */
  async setConfig(config: Controller): Promise<ApiResponse<string>> {
    console.log('setConfig', config);
    
    try {
      // Validate config before sending
      this.validateConfig(config);
      
      if (this._simulationMode) {
        return {
          success: true,
          message: 'Configuration saved successfully (simulation)',
          data: 'set config'
        };
      }
      
      const response = await this.ax.post<ApiResponse<string>>('/set_config', config);
      console.log('setConfig response', response.data);
      return response.data;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      return this.handleApiError('POST', 'set_config', error);
    }
  }

  // Network API calls
  async initNetwork(): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('init_network', {});
  }

  async getNetworkState(): Promise<boolean> {
    return this.getData<boolean>('get_mode');
  }

  async setNetworkMode(mode: 'op' | 'preOp'): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('set_mode', {mode: mode});
  }

  // Axes API calls
  async getAxes(): Promise<Axis[]> {
    return this.getData<Axis[]>('axes/');
  }

  async getAxis(idx: number): Promise<Axis> {
    return this.getData<Axis>(`axes/${idx}`);
  }

  async appendAxis(data: Axis): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('axes/append', data);
  }

  async updateAxis(data: Axis): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('axes/update', data);
  }

  async removeLastAxis(): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('axes/remove_last', {});
  }

  // Cameras API calls
  async getCameras(): Promise<Camera[]> {
    return this.getData<Camera[]>('cameras/');
  }

  async getCamera(idx: number): Promise<Camera> {
    return this.getData<Camera>(`cameras/${idx}`);
  }

  async appendCamera(data: Camera): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('cameras/append', data);
  }

  async updateCamera(data: Camera): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('cameras/update', data);
  }

  async removeLastCamera(): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('cameras/remove_last', {});
  }

  // Conveyors API calls
  async getConveyors(): Promise<Conveyor[]> {
    return this.getData<Conveyor[]>('conveyors/');
  }

  async getConveyor(idx: number): Promise<Conveyor> {
    return this.getData<Conveyor>(`conveyors/${idx}`);
  }

  async appendConveyor(data: Conveyor): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('conveyors/append', data);
  }

  async updateConveyor(data: Conveyor): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('conveyors/update', data);
  }

  async removeLastConveyor(): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('conveyors/remove_last', {});
  }

  // Groups API calls
  async getGroups(): Promise<Group[]> {
    return this.getData<Group[]>('groups/');
  }

  async getGroup(idx: number): Promise<Group> {
    return this.getData<Group>(`groups/${idx}`);
  }

  async appendGroup(data: Group): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('groups/append', data);
  }

  async updateGroup(data: Group): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('groups/update', data);
  }

  async removeLastGroup(): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('groups/remove_last', {});
  }

  // Parts API calls
  async getParts(): Promise<Part[]> {
    return this.getData<Part[]>('parts/');
  }

  async getPart(idx: number): Promise<Part> {
    return this.getData<Part>(`parts/${idx}`);
  }

  async appendPart(data: Part): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('parts/append', data);
  }

  async updatePart(data: Part): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('parts/update', data);
  }

  async removeLastPart(): Promise<ApiResponse<boolean>> {
    return this.postData<boolean>('parts/remove_last', {});
  }
}

export default ARCApi;
