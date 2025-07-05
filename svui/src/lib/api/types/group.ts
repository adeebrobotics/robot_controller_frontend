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
export interface GroupMovePosData extends GroupData {
  end_pos: number[];    // float64[]
  coord_type: string;
}

/**
 * Group relative position movement data
 */
export interface GroupMoveRelData extends GroupData {
  rel_pos: number[];    // float64[]
  coord_type: string;
}

/**
 * Group digital output data
 */
export interface GroupDigOutData extends GroupData {
  axs_idx: number;
  bit_off: number;      // uint8
  val: boolean;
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
  rz?: number;         // float64 - Z-axis rotation (optional for ARC1000)
}

/**
 * Group alarms data
 */
export interface GroupAlarmsData extends GroupData {
  alarms: number[];    // uint64[]
}

/**
 * Group sleep data
 */
export interface GroupSleepData extends GroupData {
  t_tot: number;       // float64
}

/**
 * Group speed precision data
 */
export interface GroupSpdPrcnData extends GroupData {
  prcn: number;        // uint8
}

/**
 * Motion command data for global operations
 */
export interface MotnCmdData extends BaseResponse {
  // Only contains base response fields (rslt, done)
}

// Keep the old interfaces for backward compatibility
// They will be deprecated in a future release
/**
 * @deprecated Use GroupMovePosData instead
 */
export interface GroupMovePosPrcnData extends GroupData {
  end_pos: number[];    // float64[]
  coord_type: string;
  prcn: number;        // uint8
}

/**
 * @deprecated Use GroupMoveRelData instead
 */
export interface GroupMoveRelPrcnData extends GroupData {
  rel_pos: number[];    // float64[]
  coord_type: string;
  prcn: number;        // uint8
}
