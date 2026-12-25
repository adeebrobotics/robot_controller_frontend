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
import type { RobotApi } from './client';
import { MOTION_REQ_OPTS } from './payloads';

/**
 * Motion API
 * Handles robot kinematics, axis & group trajectories, and emergency stopping.
 */
export class MotionApi {
  constructor(protected http: RobotApi) {}

  // ================================
  // Axis Motion Operations
  // ================================

  async axisMovePos(axisIdx: number, endPos: number): Promise<ApiResponse<AxisMovePosData>> {
    return this.http.reqAndWait<AxisMovePosData>('axis_move_pos', {
      axs_idx: axisIdx,
      end_pos: endPos,
    }, MOTION_REQ_OPTS);
  }

  async axisMoveVel(axisIdx: number, endVel: number): Promise<ApiResponse<AxisMoveVelData>> {
    return this.http.reqAndWait<AxisMoveVelData>('axis_move_vel', {
      axs_idx: axisIdx,
      end_vel: endVel,
    }, MOTION_REQ_OPTS);
  }

  /** Set a gantry group's configured spindle speed in RPM. */
  async gantrySetSpindleSpeed(groupIdx: number, rpm: number): Promise<ApiResponse<AxisMoveVelData>> {
    return this.http.reqAndWait<AxisMoveVelData>('gantry_set_spindle_speed', {
      grp_idx: groupIdx,
      rpm,
    }, MOTION_REQ_OPTS);
  }

  async axisMoveRel(axisIdx: number, relPos: number): Promise<ApiResponse<AxisMoveRelData>> {
    return this.http.reqAndWait<AxisMoveRelData>('axis_move_rel', {
      axs_idx: axisIdx,
      rel_pos: relPos,
    }, MOTION_REQ_OPTS);
  }

  async axisMotionDone(axisIdx: number): Promise<ApiResponse<AxisBoolData>> {
    return this.http.reqAndWait<AxisBoolData>('axis_motion_done', {
      axs_idx: axisIdx,
      val: false,
    });
  }

  async axisQuickStop(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.http.reqAndWait<AxisData>('axis_quick_stop', {
      axs_idx: axisIdx,
    });
  }

  async axisMoveHome(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.http.reqAndWait<AxisData>('axis_move_home', {
      axs_idx: axisIdx,
    }, MOTION_REQ_OPTS);
  }

  async axisSleep(axisIdx: number, tTot: number): Promise<ApiResponse<AxisSleepData>> {
    return this.http.reqAndWait<AxisSleepData>('axis_sleep', {
      axs_idx: axisIdx,
      t_tot: tTot,
    }, MOTION_REQ_OPTS);
  }

  async axisSetSpdPrcn(axisIdx: number, prcn: number = 100): Promise<ApiResponse<AxisSpdPrcnData>> {
    return this.http.reqAndWait<AxisSpdPrcnData>('axis_set_spd_prcn', {
      axs_idx: axisIdx,
      prcn,
    });
  }

  async axisGetSpdPrcn(axisIdx: number): Promise<ApiResponse<AxisSpdPrcnData>> {
    return this.http.reqAndWait<AxisSpdPrcnData>('axis_get_spd_prcn', {
      axs_idx: axisIdx,
      prcn: 0,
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
      grp_idx: groupIdx,
      rel_pos: relPos,
      coord_type: coordType,
    }, MOTION_REQ_OPTS);
  }

  async groupMotionDone(groupIdx: number): Promise<ApiResponse<GroupBoolData>> {
    return this.http.reqAndWait<GroupBoolData>('group_motion_done', {
      grp_idx: groupIdx,
      val: false,
    });
  }

  async groupGetBgnPos(
    groupIdx: number,
    coordType: string
  ): Promise<ApiResponse<GroupBgnPosData>> {
    return this.http.reqAndWait<GroupBgnPosData>('group_get_bgn_pos', {
      grp_idx: groupIdx,
      coord_type: coordType,
      bgn_pos: [],
    });
  }

  async groupQuickStop(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_quick_stop', {
      grp_idx: groupIdx,
    });
  }

  async groupMoveHome(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.http.reqAndWait<GroupData>('group_move_home', {
      grp_idx: groupIdx,
    }, MOTION_REQ_OPTS);
  }

  async groupSleep(groupIdx: number, tTot: number): Promise<ApiResponse<GroupSleepData>> {
    return this.http.reqAndWait<GroupSleepData>('group_sleep', {
      grp_idx: groupIdx,
      t_tot: tTot,
    }, MOTION_REQ_OPTS);
  }

  async groupSetSpdPrcn(groupIdx: number, prcn: number): Promise<ApiResponse<GroupSpdPrcnData>> {
    return this.http.reqAndWait<GroupSpdPrcnData>('group_set_spd_prcn', {
      grp_idx: groupIdx,
      prcn,
    });
  }

  async groupGetSpdPrcn(groupIdx: number): Promise<ApiResponse<GroupSpdPrcnData>> {
    return this.http.reqAndWait<GroupSpdPrcnData>('group_get_spd_prcn', {
      grp_idx: groupIdx,
      prcn: 0,
    });
  }

  // ================================
  // Global Motion & Safety Operations
  // ================================

  async clearAlarms(): Promise<ApiResponse<MotnCmdData>> {
    return this.http.reqAndWait<MotnCmdData>('clear_alarms', {});
  }
}
