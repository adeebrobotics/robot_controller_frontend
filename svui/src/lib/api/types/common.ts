/**
 * Common API types used across all endpoints
 */

/**
 * Basic response type for commands that only return completion status
 */
export interface CmdRspRslt {
  done: boolean;
}

/**
 * Base response interface that most API responses extend
 */
export interface BaseResponse {
  rslt: number;  // uint16 result/error code
  done: boolean;
}

/**
 * Common configuration interface
 */
export interface ApiConfig {
  baseUrl: string;
  timeout: number;
  simulationMode: boolean;
}

/**
 * Generic API response wrapper
 */
export interface ApiResponse<T> {
  success: boolean;
  data: T | undefined;
  error?: string;
}

/**
 * API error details
 */
export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

/**
 * Supported HTTP methods
 */
export type HttpMethod = 'GET' | 'POST';

/**
 * Base request options
 */
export interface RequestOptions {
  timeout?: number;
  headers?: Record<string, string>;
  params?: Record<string, string>;
}
