import axios, { type AxiosInstance } from 'axios';

import { sampleController } from '@/stores/controller'; 
import type { Axis, Camera, Conveyor, Group, Part, Controller} from '@/stores/controller';

class ARCApi {
  private _baseUrl: string;
  private ax: AxiosInstance;

  // Enable simulation mode by always retuning true on network calls
  private _simulationMode: boolean = false;

  // TODO: increase the timeout to match the timeout at the rust server.
  constructor(ip: string, port: number, timeout: number = 1000) {
    this._baseUrl = `http://${ip}:${port}`;
    this.ax = axios.create({baseURL: this._baseUrl, timeout: timeout});
  }

  // TODO: this needs more logic checks, and change anything needed.
  set simulationMode(val: boolean) {
    this._simulationMode = val;
  }

  get simulationMode(): boolean {
    return this._simulationMode;
  }

  get baseUrl(): string {
    return this._baseUrl;
  }

  // Method to get data from the server
  async getData(endpoint: string): Promise<any> {
    // TODO: return more meaningful data here or at the caller level.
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

  // Method to post data to the server
  async postData(endpoint: string, data: any = {}): Promise<any> {
    // TODO: return more meaningful data here or at the caller level.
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

  async connect(): Promise<boolean>{
    if (this._simulationMode) {
      return true;
    }
    return this.ax.get('/').then((response) => {
      return true;
    }).catch((error) => {
      console.error('Error:', error);
      return false;
    });
  }

  // Method to get the configuration from the server
  async getConfig(): Promise<Controller> {
    console.log('getConfig');
    if (this._simulationMode) {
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
    if (this._simulationMode) {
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

  /***************** Network API calls *************************/
  async initNetwork(): Promise<boolean> {
    const res = await this.postData('init_network', {});
    // NOTE: the "true" is already converted to bool?
    console.log('initNetwork response', res, typeof res);
    console.log(res)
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

  /***************** Robot Control API calls *************************/
  /**
   * Get the current positions of a robot group
   * @param grpIdx The index of the group to get positions for
   * @returns A tuple containing [jointPositions, worldPositions] where each position is a 4-vector [x,y,z,rz]
   * Note: These are simplified 4-vectors (x,y,z,rz) used by the controller, not the full joint positions used in the 3D simulator
   */
  async getRobotPos(grpIdx: number): Promise<[number[], number[]]> {
    if (this.simulationMode) {
      // Return mock data in simulation mode
      return [
        [3.311, 3.311, 3.311, 0.0], // Mock joint positions (x,y,z,rz)
        [0.0, 0.0, 700.0, 0.0] // Mock world positions (x,y,z,rz)
      ];
    }

    const cmd = {
      grp_idx: grpIdx,
      joint_pos: [],
      world_pos: [],
      rslt: 0xFFFF,
      done: false
    };
    
    try {
      const response = await this.reqAndWait('group_get_curr_pos', cmd);
      const world_pos = response.world_pos.map(pos => pos/1000); // Convert mm to m
      return [response.joint_pos, world_pos];
    } catch (error) {
      console.error('Error getting robot positions:', error);
      throw error;
    }
  }
  
}

export default ARCApi;
