import type { HttpMethod } from '../types';
import type { HttpRequestOptions } from '../base/types';

export interface CommandOptions extends HttpRequestOptions {
  maxAttempts?: number;
  waitTime?: number;
}

export interface RequestMetadata {
  method: HttpMethod;
  endpoint: string;
  requestData?: unknown;
}
