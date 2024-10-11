import axios from 'axios';

export function createAxiosInstance(ip: string, port: string) {
  return axios.create({
    baseURL: `http://${ip}:${port}`,
    // You can add more default configurations here if needed
  });
}