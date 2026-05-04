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
 * Group conveyor intercept data
 */
export interface GroupConvInterceptData extends GroupData {
  cnv_idx: number;
  prt_idx: number;
  label: string;
  drop_rz: number;     // float64
  found: boolean;
}

/**
 * Group conveyor operation data (descend/track/ascend)
 */
export interface GroupConvData extends GroupData {
  cnv_idx: number;
  coord_type: string;
}
