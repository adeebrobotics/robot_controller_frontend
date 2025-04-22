// Common API types and interfaces

/**
 * Common API types used across all endpoints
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
 * Axis Types
 */

export interface AxisData extends BaseResponse {
  axs_idx: number;
}

export interface AxisCurrPosData extends AxisData {
  curr_pos: number;  // float64
}

export interface AxisMovePosPrcnData extends AxisData {
  end_pos: number;  // float64
  prcn: number;    // uint8
}

export interface AxisMoveVelPrcnData extends AxisData {
  end_vel: number;  // float64
  prcn: number;    // uint8
}

export interface AxisMoveRelPrcnData extends AxisData {
  rel_pos: number;  // float64
  prcn: number;    // uint8
}

export interface AxisAlarmsData extends AxisData {
  alarms: number[];  // uint64[]
}

/**
 * Group Types
 */

export interface GroupData extends BaseResponse {
  grp_idx: number;
}

export interface GroupMovePosPrcnData extends GroupData {
  end_pos: number[];    // float64[]
  coord_type: string;
  prcn: number;        // uint8
}

export interface GroupMoveRelPrcnData extends GroupData {
  rel_pos: number[];    // float64[]
  coord_type: string;
  prcn: number;        // uint8
}

export interface GroupBgnPosData extends GroupData {
  coord_type: string;
  bgn_pos: number[];   // float64[]
}

export interface GroupCurrPosData extends GroupData {
  joint_pos: number[]; // float64[]
  world_pos: number[]; // float64[]
}

export interface GroupAlarmsData extends GroupData {
  alarms: number[];    // uint64[]
}

/**
 * Conveyor Types
 */

export interface ConvSpdData extends BaseResponse {
  cnv_idx: number;
  cnv_spd: number;     // float64
}

export interface GroupConvInterceptPrcnData extends GroupData {
  cnv_idx: number;
  prt_idx: number;
  label: string;
  drop_rz: number;     // float64
  prcn: number;        // uint8
  found: boolean;
}

export interface GroupConvPrcnData extends GroupData {
  cnv_idx: number;
  coord_type: string;
  prcn: number;        // uint8
}

/**
 * Low-level Control Types
 */

interface BaseCoeData extends BaseResponse {
  slv_idx: number;
  index: number;       // uint16
  sub_index: number;   // uint8
}

export interface CoeU8Data extends BaseCoeData {
  val: number;         // uint8
}

export interface CoeU16Data extends BaseCoeData {
  val: number;         // uint16
}

export interface CoeU32Data extends BaseCoeData {
  val: number;         // uint32
}

export interface Cia402OpModeData extends BaseResponse {
  slv_idx: number;
  mode: number;        // uint8
}

/**
 * Software version response type
 */
export interface SwVersionResponse extends BaseResponse {
  version: string;
}
