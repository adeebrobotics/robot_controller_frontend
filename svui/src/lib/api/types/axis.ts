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
export interface AxisMovePosData extends AxisData {
  end_pos: number;  // float64
}

/**
 * Axis velocity movement data
 */
export interface AxisMoveVelData extends AxisData {
  end_vel: number;  // float64
}

/**
 * Axis relative position movement data
 */
export interface AxisMoveRelData extends AxisData {
  rel_pos: number;  // float64
}

/**
 * Axis digital output data
 */
export interface AxisDigOutData extends AxisData {
  bit_off: number;  // uint8
  val: boolean;
}

/**
 * Axis alarms data
 */
export interface AxisAlarmsData extends AxisData {
  alarms: number[];  // uint64[]
}

/**
 * Axis sleep data
 */
export interface AxisSleepData extends AxisData {
  t_tot: number;  // float64
}

/**
 * Axis speed data
 */
export interface AxisSpdPrcnData extends AxisData {
  prcn: number;  // uint8
}

/**
 * Axis boolean data (for motion done, etc.)
 */
export interface AxisBoolData extends AxisData {
  val: boolean;
}

// Keep the old interfaces for backward compatibility
// They will be deprecated in a future release
/**
 * @deprecated Use AxisMovePosData instead
 */
export interface AxisMovePosPrcnData extends AxisData {
  end_pos: number;  // float64
  prcn: number;    // uint8
}

/**
 * @deprecated Use AxisMoveVelData instead
 */
export interface AxisMoveVelPrcnData extends AxisData {
  end_vel: number;  // float64
  prcn: number;    // uint8
}

/**
 * @deprecated Use AxisMoveRelData instead
 */
export interface AxisMoveRelPrcnData extends AxisData {
  rel_pos: number;  // float64
  prcn: number;    // uint8
}
