import type {
  ApiResponse,
  AxisData,
  AxisDigOutData,
  AxisAlarmsData,
  GroupData,
  GroupDigOutData,
  GroupAlarmsData,
  MotnCmdData,
} from './types';
import type { CommandApi } from './robot-api-client';
import { DEFAULT_PAYLOADS } from './payloads';

/**
 * Control API
 * Handles hardware actuation, servo power, alarm management, digital I/O, and tool end-effectors.
 */
export class ControlApi {
  constructor(protected http: CommandApi) {}

  // ================================
  // Axis Servo & Power
  // ================================

  async axisServoOn(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.http.reqAndWait<AxisData>('axis_servo_on', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
    });
  }

  async axisServoOff(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.http.reqAndWait<AxisData>('axis_servo_off', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
    });
  }

  /**
   * Helper to enable or disable servo power for an axis
   */
  async setAxisServo(axisIdx: number, on: boolean): Promise<ApiResponse<AxisData>> {
    return on ? this.axisServoOn(axisIdx) : this.axisServoOff(axisIdx);
  }

  // ================================
  // Group Servo & Power
  // ================================

  async groupServoOn(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_servo_on', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
    });
  }

  async groupServoOff(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_servo_off', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
    });
  }

  /**
   * Helper to enable or disable servo power for a group
   */
  async setGroupServo(groupIdx: number, on: boolean): Promise<ApiResponse<GroupData>> {
    return on ? this.groupServoOn(groupIdx) : this.groupServoOff(groupIdx);
  }

  // ================================
  // Alarms
  // ================================

  async axisClearAlarms(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.http.reqAndWait<AxisData>('axis_clear_alarms', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
    });
  }

  async clearAxisAlarms(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.axisClearAlarms(axisIdx);
  }

  async axisGetAlarms(axisIdx: number): Promise<ApiResponse<AxisAlarmsData>> {
    return this.http.reqAndWait<AxisAlarmsData>('axis_get_alarms', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
    });
  }

  async groupClearAlarms(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_clear_alarms', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
    });
  }

  async clearGroupAlarms(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.groupClearAlarms(groupIdx);
  }

  async groupGetAlarms(groupIdx: number): Promise<ApiResponse<GroupAlarmsData>> {
    return this.http.reqAndWait<GroupAlarmsData>('group_get_alarms', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
    });
  }

  async clearAlarms(): Promise<ApiResponse<MotnCmdData>> {
    return this.http.reqAndWait<MotnCmdData>('clear_alarms', DEFAULT_PAYLOADS.motion);
  }

  // ================================
  // Zeroing & Encoder Offsets
  // ================================

  async axisZero(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.http.reqAndWait<AxisData>('axis_zero', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
    });
  }

  async groupZero(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_zero', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
    });
  }

  // ================================
  // Digital I/O Operations
  // ================================

  async axisWriteDigOut(
    axisIdx: number,
    bitOff: number,
    val: boolean
  ): Promise<ApiResponse<AxisDigOutData>> {
    return this.http.reqAndWait<AxisDigOutData>('axis_write_dig_out', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
      bit_off: bitOff,
      val,
    });
  }

  async setDigitalOutput(
    axisIdx: number,
    bitOff: number,
    val: boolean
  ): Promise<ApiResponse<AxisDigOutData>> {
    return this.axisWriteDigOut(axisIdx, bitOff, val);
  }

  async axisReadDigIn(axisIdx: number, bitOff: number): Promise<ApiResponse<AxisDigOutData>> {
    return this.http.reqAndWait<AxisDigOutData>('axis_read_dig_in', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
      bit_off: bitOff,
      val: false,
    });
  }

  async groupWriteDigOut(
    groupIdx: number,
    axisIdx: number,
    bitOff: number,
    val: boolean
  ): Promise<ApiResponse<GroupDigOutData>> {
    return this.http.reqAndWait<GroupDigOutData>('group_write_dig_out', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      axs_idx: axisIdx,
      bit_off: bitOff,
      val,
    });
  }

  // ================================
  // Group End Effector Methods
  // ================================

  async groupEndEffEngage(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_end_eff_engage', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
    });
  }

  async groupEndEffEject(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_end_eff_eject', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
    });
  }

  async groupEndEffClear(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_end_eff_clear', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
    });
  }
}
