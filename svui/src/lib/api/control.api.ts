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
import type { RobotApi } from './client';

/**
 * Control API
 * Handles hardware actuation, servo power, alarm management, digital I/O, and tool end-effectors.
 */
export class ControlApi {
  constructor(protected http: RobotApi) {}

  // ================================
  // Axis Servo & Power
  // ================================

  async axisServoOn(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.http.reqAndWait<AxisData>('axis_servo_on', {
      axs_idx: axisIdx,
    });
  }

  async axisServoOff(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.http.reqAndWait<AxisData>('axis_servo_off', {
      axs_idx: axisIdx,
    });
  }

  // ================================
  // Group Servo & Power
  // ================================

  async groupServoOn(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_servo_on', {
      grp_idx: groupIdx,
    });
  }

  async groupServoOff(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_servo_off', {
      grp_idx: groupIdx,
    });
  }

  // ================================
  // Alarms
  // ================================

  async axisClearAlarms(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.http.reqAndWait<AxisData>('axis_clear_alarms', {
      axs_idx: axisIdx,
    });
  }

  async axisGetAlarms(axisIdx: number): Promise<ApiResponse<AxisAlarmsData>> {
    return this.http.reqAndWait<AxisAlarmsData>('axis_get_alarms', {
      axs_idx: axisIdx,
    });
  }

  async groupClearAlarms(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_clear_alarms', {
      grp_idx: groupIdx,
    });
  }

  async groupGetAlarms(groupIdx: number): Promise<ApiResponse<GroupAlarmsData>> {
    return this.http.reqAndWait<GroupAlarmsData>('group_get_alarms', {
      grp_idx: groupIdx,
    });
  }

  async clearAlarms(): Promise<ApiResponse<MotnCmdData>> {
    return this.http.reqAndWait<MotnCmdData>('clear_alarms', {});
  }

  // ================================
  // Zeroing & Encoder Offsets
  // ================================

  async axisZero(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.http.reqAndWait<AxisData>('axis_zero', {
      axs_idx: axisIdx,
    });
  }

  async groupZero(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_zero', {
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
      axs_idx: axisIdx,
      bit_off: bitOff,
      val,
    });
  }

  async axisReadDigIn(axisIdx: number, bitOff: number): Promise<ApiResponse<AxisDigOutData>> {
    return this.http.reqAndWait<AxisDigOutData>('axis_read_dig_in', {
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
      grp_idx: groupIdx,
    });
  }

  async groupEndEffEject(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_end_eff_eject', {
      grp_idx: groupIdx,
    });
  }

  async groupEndEffClear(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_end_eff_clear', {
      grp_idx: groupIdx,
    });
  }
}
