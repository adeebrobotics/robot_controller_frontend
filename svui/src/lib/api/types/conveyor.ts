import type { BaseResponse } from './common';
import type { GroupData } from './group';

/**
 * Conveyor speed data
 */
export interface ConvSpdData extends BaseResponse {
  cnv_idx: number;
  cnv_spd: number;     // float64
}

/**
 * Conveyor camera data
 */
export interface ConvCamData extends BaseResponse {
  cnv_idx: number;
  cam_idx: number;
}

export interface ContCamData extends BaseResponse {
  cnt_idx: number;
  cam_idx: number;
}

/**
 * Group conveyor camera data (from conv_cam_calibrate_pos)
 */
export interface GroupConvCamData extends GroupData {
  cnv_idx: number;
  cam_idx: number;
}

/**
 * Group conveyor dropoff data (from group_conv_intercept_dropoff and group_conv_dropoff)
 */
export interface GroupConvDropoffData extends GroupData {
  cnv_idx: number;
  prt_idx: number;
  drop_rz: number;     // float64
}

/**
 * Group conveyor pickup data (from group_conv_intercept_pickup and group_conv_pickup)
 */
export interface GroupConvPickupData extends GroupData {
  cnv_idx: number;
  prt_idx: number;
  label: string;
  drop_rz: number;     // float64
}

/**
 * Group conveyor intercept data (backward compatibility alias for GroupConvPickupData)
 */
export interface GroupConvInterceptData extends GroupConvPickupData {
  found?: boolean;
}

/**
 * Group conveyor operation data (descend/track/ascend)
 * Matches backend GroupConvData: { grp_idx, cnv_idx, cmd_idx, rslt, done }
 */
export interface GroupConvData extends GroupData {
  cnv_idx: number;
}

