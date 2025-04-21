import axios, { type AxiosInstance } from 'axios';
import type { Axis, Camera, Conveyor, Group, Part, Controller } from '../stores/controller';
import { sampleController } from '../stores/controller';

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

  private async getData(endpoint: string): Promise<any> {
    if (this._simulationMode) {
      return true;
    }
    try {
      const response = await this.ax.get(`${this.baseUrl}/${endpoint}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching data:', error);
      throw error;
    }
  }

  private async postData(endpoint: string, data: any = {}): Promise<any> {
    if (this._simulationMode) {
      return true;
    }
    try {
      const response = await this.ax.post(`${this._baseUrl}/${endpoint}`, data, {
        headers: {
          'Content-Type': 'application/json'
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error posting data:', error);
      throw error;
    }
  }

  async reqAndWait(endpoint: string, data: any = {}): Promise<any> {
    const postres = await this.postData(endpoint, data);
    while (true) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      const getres = await this.getData(endpoint);
      if (getres.done) {
        return getres;
      }
    }
  }

  async connect(): Promise<boolean> {
    if (this._simulationMode) {
      return true;
    }
    return this.ax.get('/').then(() => true).catch((error) => {
      console.error('Error:', error);
      return false;
    });
  }

  async getConfig(): Promise<Controller> {
    console.log('getConfig');
    if (this._simulationMode) {
      return sampleController;
    }
    try {
      const response = await this.ax.get('/get_config');
      console.log('getConfig response', response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching config:', error);
      throw error;
    }
  }

  async setConfig(config: Controller): Promise<string> {
    console.log('setConfig', config);
    if (this._simulationMode) {
      return 'set config';
    }
    try {
      const response = await this.ax.post('/set_config', config);
      console.log('setConfig response', response.data);
      return response.data;
    } catch (error) {
      console.error('Error setting config:', error);
      throw error;
    }
  }

  // Network API calls
  async initNetwork(): Promise<boolean> {
    return this.postData('init_network', {});
  }

  async getNetworkState(): Promise<boolean> {
    return this.getData('get_mode');
  }

  async setNetworkMode(mode: 'op' | 'preOp'): Promise<boolean> {
    return this.postData('set_mode', {mode: mode});
  }

  // Axes API calls
  async getAxes(): Promise<any> {
    return this.getData('axes/');
  }

  async getAxis(idx: number): Promise<any> {
    return this.getData(`axes/${idx}`);
  }

  async appendAxis(data: Axis): Promise<boolean> {
    return this.postData('axes/append', data);
  }

  async updateAxis(data: Axis): Promise<boolean> {
    return this.postData('axes/update', data);
  }

  async removeLastAxis(): Promise<boolean> {
    return this.postData('axes/remove_last', {});
  }

  // Cameras API calls
  async getCameras(): Promise<any> {
    return this.getData('cameras/');
  }

  async getCamera(idx: number): Promise<any> {
    return this.getData(`cameras/${idx}`);
  }

  async appendCamera(data: Camera): Promise<boolean> {
    return this.postData('cameras/append', data);
  }

  async updateCamera(data: Camera): Promise<boolean> {
    return this.postData('cameras/update', data);
  }

  async removeLastCamera(): Promise<boolean> {
    return this.postData('cameras/remove_last', {});
  }

  // Conveyors API calls
  async getConveyors(): Promise<any> {
    return this.getData('conveyors/');
  }

  async getConveyor(idx: number): Promise<any> {
    return this.getData(`conveyors/${idx}`);
  }

  async appendConveyor(data: Conveyor): Promise<boolean> {
    return this.postData('conveyors/append', data);
  }

  async updateConveyor(data: Conveyor): Promise<boolean> {
    return this.postData('conveyors/update', data);
  }

  async removeLastConveyor(): Promise<boolean> {
    return this.postData('conveyors/remove_last', {});
  }

  // Groups API calls
  async getGroups(): Promise<any> {
    return this.getData('groups/');
  }

  async getGroup(idx: number): Promise<any> {
    return this.getData(`groups/${idx}`);
  }

  async appendGroup(data: Group): Promise<boolean> {
    return this.postData('groups/append', data);
  }

  async updateGroup(data: Group): Promise<boolean> {
    return this.postData('groups/update', data);
  }

  async removeLastGroup(): Promise<boolean> {
    return this.postData('groups/remove_last', {});
  }

  // Parts API calls
  async getParts(): Promise<any> {
    return this.getData('parts/');
  }

  async getPart(idx: number): Promise<any> {
    return this.getData(`parts/${idx}`);
  }

  async appendPart(data: Part): Promise<boolean> {
    return this.postData('parts/append', data);
  }

  async updatePart(data: Part): Promise<boolean> {
    return this.postData('parts/update', data);
  }

  async removeLastPart(): Promise<boolean> {
    return this.postData('parts/remove_last', {});
  }
}

export default ARCApi;
