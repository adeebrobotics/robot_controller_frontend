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
 * Group conveyor intercept data
 */
export interface GroupConvInterceptPrcnData extends GroupData {
  cnv_idx: number;
  prt_idx: number;
  label: string;
  drop_rz: number;     // float64
  prcn: number;        // uint8
  found: boolean;
}

/**
 * Group conveyor operation data (descend/track/ascend)
 */
export interface GroupConvPrcnData extends GroupData {
  cnv_idx: number;
  coord_type: string;
  prcn: number;        // uint8
}
