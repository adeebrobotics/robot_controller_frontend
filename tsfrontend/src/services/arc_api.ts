import axios, { type AxiosInstance } from 'axios';

import { sampleController } from '@/stores/controller'; 
import type { Axis, Camera, Conveyor, Group, Part, Controller} from '@/stores/controller';

class ARCApi {
  private _baseUrl: string;
  private ax: AxiosInstance;

  // this is just a flag to see we were able to make a connection to the server. 
  // TODO: maybe we should poll the server every so aften to check if the connection is alive
  private connected: boolean;

  // Enable simulation mode by always retuning true on network calls
  private simulationMode: boolean = false;

  // TODO: increase the timeout to match the timeout at the rust server.
  constructor(ip: string, port: number, timeout: number = 1000) {
    this._baseUrl = `http://${ip}:${port}`;
    this.ax = axios.create({baseURL: this._baseUrl, timeout: timeout});
    this.connected = false

    // this.connect(); // Initialize on construct?
  }

  // Method to get data from the server
  async getData(endpoint: string): Promise<any> {
    console.log('getData', endpoint);
    // TODO: return more meaningful data here or at the caller level.
    if (this.simulationMode) {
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

  // Method to post data to the server
  async postData(endpoint: string, data: any): Promise<any> {
    console.log('postData', endpoint, data);
    // TODO: return more meaningful data here or at the caller level.
    if (this.simulationMode) {
      return true;
    }
    try {
      const response = await this.ax.post(`${this._baseUrl}/${endpoint}`, data);
      console.log('postData response', response.data);
      return response.data;
    } catch (error) {
      console.error('Error posting data:', error);
      throw error;
    }
  }

  async connect(): Promise<boolean>{
    if (this.simulationMode) {
      this.connected = true;
      return true;
    }
    return this.ax.get('/').then((response) => {
      this.connected = true; 
      return true;
    }).catch((error) => {
      console.error('Error:', error);
      this.connected = false;
      return false;
    });
  }

    // Method to get the configuration from the server
    async getConfig(): Promise<Controller> {
      console.log('getConfig');
      if (this.simulationMode) {
        return sampleController as Controller; // Return a mock config in simulation mode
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
  
    // Method to set the configuration on the server
    async setConfig(config: Controller): Promise<string> {
      console.log('setConfig', config);
      if (this.simulationMode) {
        return 'set config'; // Return a mock response in simulation mode
      }
      try {
        const response = await this.ax.post('/set_config', config);
        console.log('setConfig response', response.data);
        return response.data; // Assuming the response is a string
      } catch (error) {
        console.error('Error setting config:', error);
        throw error;
      }
    }

  get baseUrl(): string { return this._baseUrl; }

  /***************** Network API calls *************************/
  async initNetwork(): Promise<boolean> {
    const res = await this.postData('init_network', {});
    // NOTE: the "true" is already converted to bool?
    console.log('initNetwork response', res, typeof res);
    return res;
  }
  async getNetworkState(): Promise<boolean> {
    return this.getData('get_mode');
  }
  async setNetworkMode(mode: 'op' | 'preOp'): Promise<boolean> {
    return this.postData('set_mode', {mode: mode});
  }

  /***************** Axis API calls *************************/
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

  /***************** Cameras API calls *************************/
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

  /***************** Conveyors API calls *************************/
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

  /***************** Groups API calls *************************/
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

  /***************** Parts API calls *************************/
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
