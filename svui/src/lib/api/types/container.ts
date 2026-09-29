import type { BaseResponse } from './common';
import type { GroupData } from './group';

/**
 * Group container camera data (from cont_cam_calibrate_pos)
 */
export interface GroupContCamData extends GroupData {
  cnt_idx: number;
  cam_idx: number;
}

/**
 * Group container dropoff data (from group_cont_intercept_dropoff and group_cont_dropoff)
 */
export interface GroupContDropoffData extends GroupData {
  cnt_idx: number;
  prt_idx: number;
  drop_rz: number;
}

/**
 * Group container pickup data (from group_cont_intercept_pickup and group_cont_pickup)
 */
export interface GroupContPickupData extends GroupData {
  cnt_idx: number;
  prt_idx: number;
  drop_rz: number;
}

/**
 * Group container intercept data (backward compatibility alias)
 */
export interface GroupContInterceptData extends GroupData {
  cnt_idx: number;
  prt_idx: number;
  drop_rz?: number;
}

/**
 * Group container operation data
 */
export interface GroupContData extends GroupData {
  cnt_idx: number;
}

/**
 * Container data
 */
export interface ContData extends BaseResponse {
  cnt_idx: number;
}

/**
 * Container part data
 */
export interface ContPartData extends ContData {
  prt_idx: number;
}

/**
 * Container boolean data
 */
export interface ContBoolData extends ContData {
  val: boolean;
}

/**
 * Container part boolean data
 */
export interface ContPartBoolData extends ContPartData {
  val: boolean;
}

/**
 * Group container pickup with indexing data
 */
export interface GroupContPickupIdxData extends GroupData {
  cnt_idx: number;
  prt_idx: number;
  drop_rz: number;
  i_idx: number;
  j_idx: number;
  k_idx: number;
} 