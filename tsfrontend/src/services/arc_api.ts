import axios, { type AxiosInstance } from 'axios';

class ARCApi {
  private _baseUrl: string;
  private ax: AxiosInstance;

  // this is just a flag to see we were able to make a connection to the server. 
  // TODO: maybe we should poll the server every so aften to check if the connection is alive
  private connected: boolean;

  // TODO: increase the timeout to match the timeout at the rust server.
  constructor(ip: string, port: number, timeout: number = 1000) {
    this._baseUrl = `http://${ip}:${port}`;
    this.ax = axios.create({baseURL: this._baseUrl, timeout: timeout});
    this.connected = false

    // this.connect(); // Initialize on construct?
  }

  // Method to get data from the server
  async getData(endpoint: string): Promise<any> {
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
    try {
      const response = await this.ax.post(`${this._baseUrl}/${endpoint}`, data);
      return response.data;
    } catch (error) {
      console.error('Error posting data:', error);
      throw error;
    }
  }

  async connect(): Promise<boolean>{
    return this.ax.get('/').then((response) => {
      this.connected = true; 
      return true;
    }).catch((error) => {
      console.error('Error:', error);
      this.connected = false;
      return false;
    });
  }

  get baseUrl(): string { return this._baseUrl; }
}

export default ARCApi;

