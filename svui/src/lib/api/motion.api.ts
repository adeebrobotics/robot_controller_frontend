import type {
  ApiResponse,
  AxisData,
  AxisMovePosData,
  AxisMoveVelData,
  AxisMoveRelData,
  AxisBoolData,
  AxisSleepData,
  AxisSpdPrcnData,
  GroupData,
  GroupMovePosData,
  GroupMoveRelData,
  GroupBoolData,
  GroupBgnPosData,
  GroupSleepData,
  GroupSpdPrcnData,
  MotnCmdData,
} from './types';
import type { CommandApi } from './robot-api-client';
import { DEFAULT_PAYLOADS, MOTION_REQ_OPTS } from './payloads';

/**
 * Motion API
 * Handles robot kinematics, axis & group trajectories, jogging, and emergency stopping.
 */
export class MotionApi {
  constructor(protected http: CommandApi) {}

  // ================================
  // Axis Motion Operations
  // ================================

  async axisMovePos(axisIdx: number, endPos: number): Promise<ApiResponse<AxisMovePosData>> {
    if (typeof axisIdx !== 'number' || isNaN(axisIdx) || axisIdx < 0) {
      return {
        success: false,
        error: { code: 'INVALID_ARGUMENT', message: `Invalid axisIdx: ${axisIdx}` }
      };
    }
    return this.http.reqAndWait<AxisMovePosData>('axis_move_pos', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
      end_pos: endPos,
    }, MOTION_REQ_OPTS);
  }

  async axisMoveVel(axisIdx: number, endVel: number): Promise<ApiResponse<AxisMoveVelData>> {
    if (typeof axisIdx !== 'number' || isNaN(axisIdx) || axisIdx < 0) {
      return {
        success: false,
        error: { code: 'INVALID_ARGUMENT', message: `Invalid axisIdx: ${axisIdx}` }
      };
    }
    return this.http.reqAndWait<AxisMoveVelData>('axis_move_vel', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
      end_vel: endVel,
    }, MOTION_REQ_OPTS);
  }

  async axisMoveRel(axisIdx: number, relPos: number): Promise<ApiResponse<AxisMoveRelData>> {
    if (typeof axisIdx !== 'number' || isNaN(axisIdx) || axisIdx < 0) {
      return {
        success: false,
        error: { code: 'INVALID_ARGUMENT', message: `Invalid axisIdx: ${axisIdx}` }
      };
    }
    return this.http.reqAndWait<AxisMoveRelData>('axis_move_rel', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
      rel_pos: relPos,
    }, MOTION_REQ_OPTS);
  }

  async axisMotionDone(axisIdx: number): Promise<ApiResponse<AxisBoolData>> {
    if (typeof axisIdx !== 'number' || isNaN(axisIdx) || axisIdx < 0) {
      return {
        success: false,
        error: { code: 'INVALID_ARGUMENT', message: `Invalid axisIdx: ${axisIdx}` }
      };
    }
    return this.http.reqAndWait<AxisBoolData>('axis_motion_done', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
      val: false,
    });
  }

  async axisQuickStop(axisIdx: number): Promise<ApiResponse<AxisData>> {
    if (typeof axisIdx !== 'number' || isNaN(axisIdx) || axisIdx < 0) {
      return {
        success: false,
        error: { code: 'INVALID_ARGUMENT', message: `Invalid axisIdx: ${axisIdx}` }
      };
    }
    return this.http.reqAndWait<AxisData>('axis_quick_stop', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
    });
  }

  async axisMoveHome(axisIdx: number): Promise<ApiResponse<AxisData>> {
    if (typeof axisIdx !== 'number' || isNaN(axisIdx) || axisIdx < 0) {
      return {
        success: false,
        error: { code: 'INVALID_ARGUMENT', message: `Invalid axisIdx: ${axisIdx}` }
      };
    }
    return this.http.reqAndWait<AxisData>('axis_move_home', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
    }, MOTION_REQ_OPTS);
  }

  async axisSleep(axisIdx: number, tTot: number): Promise<ApiResponse<AxisSleepData>> {
    return this.http.reqAndWait<AxisSleepData>('axis_sleep', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
      t_tot: tTot,
    }, MOTION_REQ_OPTS);
  }

  async axisSetSpd(axisIdx: number, prcn: number = 100): Promise<ApiResponse<AxisSpdPrcnData>> {
    return this.http.reqAndWait<AxisSpdPrcnData>('axis_set_spd_prcn', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
      prcn,
    });
  }

  async axisGetSpd(axisIdx: number): Promise<ApiResponse<AxisSpdPrcnData>> {
    return this.http.reqAndWait<AxisSpdPrcnData>('axis_get_spd_prcn', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
    });
  }

  // ================================
  // Group Motion Operations
  // ================================

  async groupMovePos(
    groupIdx: number,
    endPos: number[],
    coordType: string
  ): Promise<ApiResponse<GroupMovePosData>> {
    return this.http.reqAndWait<GroupMovePosData>('group_move_pos', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      end_pos: endPos,
      coord_type: coordType,
    }, MOTION_REQ_OPTS);
  }

  async groupMoveRel(
    groupIdx: number,
    relPos: number[],
    coordType: string
  ): Promise<ApiResponse<GroupMoveRelData>> {
    return this.http.reqAndWait<GroupMoveRelData>('group_move_rel', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      rel_pos: relPos,
      coord_type: coordType,
    }, MOTION_REQ_OPTS);
  }

  async groupMotionDone(groupIdx: number): Promise<ApiResponse<GroupBoolData>> {
    return this.http.reqAndWait<GroupBoolData>('group_motion_done', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      val: false,
    });
  }

  async groupGetBgnPos(
    groupIdx: number,
    coordType: string
  ): Promise<ApiResponse<GroupBgnPosData>> {
    return this.http.reqAndWait<GroupBgnPosData>('group_get_bgn_pos', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      coord_type: coordType,
      bgn_pos: [],
    });
  }

  async groupQuickStop(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_quick_stop', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
    });
  }

  async groupMoveHome(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_move_home', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
    }, MOTION_REQ_OPTS);
  }

  async groupSleep(groupIdx: number, tTot: number): Promise<ApiResponse<GroupSleepData>> {
    return this.http.reqAndWait<GroupSleepData>('group_sleep', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      t_tot: tTot,
    }, MOTION_REQ_OPTS);
  }

  async groupSetSpdPrcn(groupIdx: number, prcn: number): Promise<ApiResponse<GroupSpdPrcnData>> {
    return this.http.reqAndWait<GroupSpdPrcnData>('group_set_spd_prcn', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      prcn,
    });
  }

  async groupGetSpdPrcn(groupIdx: number): Promise<ApiResponse<GroupSpdPrcnData>> {
    return this.http.reqAndWait<GroupSpdPrcnData>('group_get_spd_prcn', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
    });
  }

  // ================================
  // Global Motion & Safety Operations
  // ================================

  async clearAlarms(): Promise<ApiResponse<MotnCmdData>> {
    return this.http.reqAndWait<MotnCmdData>('clear_alarms', DEFAULT_PAYLOADS.motion);
  }

  async emergencyStop(): Promise<ApiResponse<MotnCmdData>> {
    return this.http.reqAndWait<MotnCmdData>('emergency_stop', DEFAULT_PAYLOADS.motion);
  }

  // ================================
  // v1.0 Step 3.1 Domain Aliases & Jog Helpers
  // ================================

  /**
   * Relative jog movement for an individual axis
   */
  async axisJog(axisIdx: number, distance: number): Promise<ApiResponse<AxisMoveRelData>> {
    return this.axisMoveRel(axisIdx, distance);
  }

  /**
   * Relative jog movement for a kinematic group
   */
  async groupJog(
    groupIdx: number,
    relPos: number[],
    coordType: string = 'World'
  ): Promise<ApiResponse<GroupMoveRelData>> {
    return this.groupMoveRel(groupIdx, relPos, coordType);
  }

  /**
   * Alias for quick stopping an individual axis
   */
  async stopAxis(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.axisQuickStop(axisIdx);
  }

  /**
   * Alias for quick stopping a group
   */
  async stopGroup(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.groupQuickStop(groupIdx);
  }
}
