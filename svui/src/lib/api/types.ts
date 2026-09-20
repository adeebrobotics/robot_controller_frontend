/**
 * Re-export all types from the modular types directory
 * This file is maintained for backward compatibility
 * New code should import directly from the types/ directory
 */

export * from './types/common';
export * from './types/axis';
export * from './types/group';
export * from './types/conveyor';
export * from './types/container';
export * from './types/coe';

/**
 * Common API types and interfaces
 */

/**
 * Base response interface that most API responses extend
 */
export interface BaseResponse {
  rslt: number;  // uint16 result/error code
  done: boolean;
}

/**
 * Basic response type for commands that only return completion status
 */
export interface CmdRspRslt extends BaseResponse {
  // Inherits rslt and done from BaseResponse
}

/**
 * Configration save to file data
 */
export interface ConfigSaveData extends BaseResponse {
  config:  unknown;
  file_name: string;
}

/**
 * Common configuration interface
 */
export interface ApiConfig {
  baseUrl: string;
  timeout: number;
}

/**
 * Generic API response wrapper
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;  // Making data optional to handle undefined case
  error?: ApiError;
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
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

/**
 * Base request options
 */
export interface RequestOptions extends Record<string, unknown> {
  timeout?: number;
  headers?: Record<string, string>;
  params?: Record<string, string>;
  silent?: boolean;
}

/**
 * API Resource types (matching server types)
 */
export interface ResourceId {
  id: number;
}

export interface ApiResult<T> {
  data?: T;
  error?: ApiError;
}

/**
 * Software version response type
 * This type is not yet moved to the modular structure
 */

export interface SwVersionResponse extends BaseResponse {
  version: string;
}

/**
 * Slave count response type
 */
export interface SlaveCountResponse extends BaseResponse {
  num_slaves: number;
  num_slvs?: number;
}
