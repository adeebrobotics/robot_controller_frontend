import type {
  ApiResponse,
  AxisCurrPosData,
  GroupCurrPosData,
  AxisAlarmsData,
  GroupAlarmsData,
  StatusData,
} from './types';
import type { RobotApi } from './client';
import { InstantQueryCache } from './base/cache';

/**
 * Telemetry API
 * Handles high-frequency observations, instant queries, and legacy position reads.
 */
export class TelemetryApi {
  private readonly cache = new InstantQueryCache(5000);

  constructor(protected http: RobotApi) {}

  // ================================
  // Instant Query Routes
  // ================================

  /** Get instant status snapshot of the controller */
  async getStatusInst(): Promise<ApiResponse<StatusData>> {
    return this.cache.execute('controller_status', () =>
      this.http.get<StatusData>('get_status_inst')
    );
  }

  /** Get instant current position for an axis */
  async axisGetCurrPosInst(axisIdx: number): Promise<ApiResponse<AxisCurrPosData>> {
    return this.cache.execute(`axis_pos_${axisIdx}`, () =>
      this.http.get<AxisCurrPosData>(`axis_get_curr_pos_inst/${axisIdx}`)
    );
  }

  /** Get instant current position for a group */
  async groupGetCurrPosInst(groupIdx: number): Promise<ApiResponse<GroupCurrPosData>> {
    return this.cache.execute(`group_pos_${groupIdx}`, () =>
      this.http.get<GroupCurrPosData>(`group_get_curr_pos_inst/${groupIdx}`)
    );
  }

  /** Get instant alarms for an axis */
  async axisGetAlarmsInst(axisIdx: number): Promise<ApiResponse<AxisAlarmsData>> {
    return this.cache.execute(`axis_alarms_${axisIdx}`, () =>
      this.http.get<AxisAlarmsData>(`axis_get_alarms_inst/${axisIdx}`)
    );
  }

  /** Get instant alarms for a group */
  async groupGetAlarmsInst(groupIdx: number): Promise<ApiResponse<GroupAlarmsData>> {
    return this.cache.execute(`group_alarms_${groupIdx}`, () =>
      this.http.get<GroupAlarmsData>(`group_get_alarms_inst/${groupIdx}`)
    );
  }

  // ================================
  // Legacy Position Information Endpoints (POST + GET poll)
  // ================================

  async getAxisCurrentPosition(axisIdx: number): Promise<ApiResponse<AxisCurrPosData>> {
    return this.http.reqAndWait<AxisCurrPosData>('axis_get_curr_pos', {
      axs_idx: axisIdx,
      curr_pos: 0,
    });
  }

  async getGroupCurrentPosition(groupIdx: number): Promise<ApiResponse<GroupCurrPosData>> {
    return this.http.reqAndWait<GroupCurrPosData>('group_get_curr_pos', {
      grp_idx: groupIdx,
      joint_pos: [],
      world_pos: [],
    });
  }
}
