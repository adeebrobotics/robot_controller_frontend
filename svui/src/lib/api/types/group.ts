import type { BaseResponse } from './common';

/**
 * Base group data interface
 */
export interface GroupData extends BaseResponse {
  grp_idx: number;
}

/**
 * Group absolute position movement data
 */
export interface GroupMovePosPrcnData extends GroupData {
  end_pos: number[];    // float64[]
  coord_type: string;
  prcn: number;        // uint8
}

/**
 * Group relative position movement data
 */
export interface GroupMoveRelPrcnData extends GroupData {
  rel_pos: number[];    // float64[]
  coord_type: string;
  prcn: number;        // uint8
}

/**
 * Group beginning position data
 */
export interface GroupBgnPosData extends GroupData {
  coord_type: string;
  bgn_pos: number[];   // float64[]
}

/**
 * Group current position data
 */
export interface GroupCurrPosData extends GroupData {
  joint_pos: number[]; // float64[]
  world_pos: number[]; // float64[]
}

/**
 * Group alarms data
 */
export interface GroupAlarmsData extends GroupData {
  alarms: number[];    // uint64[]
}
