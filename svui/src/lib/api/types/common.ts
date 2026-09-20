/**
 * Common API types used across all endpoints
 */

/**
 * Common API response interfaces
 */

/**
 * Base response interface that most API responses extend
 */
export interface BaseResponse {
  rslt: number;  // uint16 result/error code
  done: boolean;
  // Caching properties for instant queries
  timestamp?: number;  // Unix timestamp when data was fetched
  isStale?: boolean;   // True if data is from cache due to backend being busy
}

/**
 * Basic response type for commands that only return completion status
 */
export interface CmdRspRslt extends BaseResponse {
  // Inherits rslt and done from BaseResponse
}

/**
 * Motion command data for global operations
 */
export interface MotnCmdData extends BaseResponse {
  // Only contains base response fields (rslt, done)
}

/**
 * Server configuration
 */
export interface ServerConfig {
  baseUrl: string;
  timeout: number;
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
 * API info response for root endpoint
 */
export interface ApiInfo extends BaseResponse {
  message: string;
}

/**
 * Network interfaces response
 */
export interface InterfacesData extends BaseResponse {
  interfaces: string[];
}

/**
 * Individual axis status information
 */
export interface AxisStatus {
  curr_pos: number;    // Current position in degrees/mm
  alarms: number[];    // Array of alarm codes
  servo_on: boolean;   // Servo enabled status
}

/**
 * Individual group status information
 */
export interface GroupStatus {
  curr_joint_pos: number[];  // Current joint positions
  curr_world_pos: number[];  // Current world positions
  alarms: number[];          // Array of alarm codes
  servo_on: boolean;         // Servo enabled status
}

/**
 * Complete controller status data
 */
export interface StatusData extends BaseResponse {
  axes_status: AxisStatus[];    // Status for all axes
  groups_status: GroupStatus[]; // Status for all groups
}

/**
 * Configuration save data with filename
 * Matches backend ConfigSaveData structure
 */
export interface ConfigSaveData {
  config: unknown;     // Full configuration object
  file_name: string;   // Filename to save to (empty string = overwrite current)
}
