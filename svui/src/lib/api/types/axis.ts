import type { BaseResponse } from './common';

/**
 * Base axis data interface
 */
export interface AxisData extends BaseResponse {
  axs_idx: number;
}

/**
 * Axis current position data
 */
export interface AxisCurrPosData extends AxisData {
  curr_pos: number;  // float64
}

/**
 * Axis absolute position movement data
 */
export interface AxisMovePosPrcnData extends AxisData {
  end_pos: number;  // float64
  prcn: number;    // uint8
}

/**
 * Axis velocity movement data
 */
export interface AxisMoveVelPrcnData extends AxisData {
  end_vel: number;  // float64
  prcn: number;    // uint8
}

/**
 * Axis relative position movement data
 */
export interface AxisMoveRelPrcnData extends AxisData {
  rel_pos: number;  // float64
  prcn: number;    // uint8
}

/**
 * Axis alarms data
 */
export interface AxisAlarmsData extends AxisData {
  alarms: number[];  // uint64[]
}
