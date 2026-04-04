import type {
  ApiResponse,
  BaseResponse,
  CmdRspRslt,
  AxisData,
  AxisCurrPosData,
  AxisMovePosData,
  AxisMoveVelData,
  AxisMoveRelData,
  AxisDigOutData,
  AxisAlarmsData,
  AxisSleepData,
  AxisSpdPrcnData,
  AxisBoolData,
  GroupData,
  GroupMovePosData,
  GroupMoveRelData,
  GroupDigOutData,
  GroupBgnPosData,
  GroupCurrPosData,
  GroupAlarmsData,
  GroupSleepData,
  GroupSpdPrcnData,
  GroupBoolData,
  MotnCmdData,
  ConvSpdData,
  ConvCamData,
  ContCamData,
  GroupConvInterceptData,
  GroupConvData,
  CoeU8Data,
  CoeU16Data,
  CoeU32Data,
  Cia402OpModeData,
  SwVersionResponse,
  SlaveCountResponse,
  ServerConfig,
  GroupContInterceptData,
  GroupContData,
  GroupContPickupIdxData,
  ContData,
  ContPartData,
  ContBoolData,
  ContPartBoolData,
  ApiInfo,
  InterfacesData,
  ApiError,
  StatusData,
  ConfigSaveData,
  CoeNumObjectsData,
  CoeObjInfoData,
} from './types';

import { BaseApi } from './base';
import { logger } from '$lib/utils/logger';
import { get } from 'svelte/store';

/**
 * Default payload objects with base response fields
 * 
 * These ensure all POST requests include required rslt and done fields
 * that the server expects for proper validation. Usage pattern:
 * 
 * { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx, additional_field: value }
 * 
 * This pattern ensures consistent payload structure across all API calls.
 */
const DEFAULT_PAYLOADS = {
  base: { rslt: 0, done: false },
  axis: { rslt: 0, done: false, axs_idx: 0 } as AxisData,
  group: { rslt: 0, done: false, grp_idx: 0 } as GroupData,
  motion: { rslt: 0, done: false } as MotnCmdData,
  ecat: { rslt: 0, done: false } as CmdRspRslt,
  conveyor: { rslt: 0, done: false, cnv_idx: 0, cnv_spd: 0 } as ConvSpdData,
  coe: { rslt: 0, done: false, slv_idx: 0, index: 0, sub_index: 0, val: 0 },
  slaves: { rslt: 0, done: false, num_slaves: 0 },
  network: { interfaces: [] } 
} as const;

/**
 * CoE reqAndWait tuning:
 * - Values: fast polling (small wait time, limited attempts)
 * - Metadata: a bit longer but still far faster than default 1s polling
 */
const COE_VALUE_REQ_OPTS = { waitTime: 50, maxAttempts: 12 };
const COE_META_REQ_OPTS  = { waitTime: 20, maxAttempts: 10 };

/**
 * Server API implementation
 * Direct mappings to server endpoints with proper payload validation
 */
class ServerApi extends BaseApi {
  // Cache for instant queries with timestamps
  private instantQueryCache = new Map<string, { data: any; timestamp: number }>();
  private readonly CACHE_EXPIRY_MS = 5000; // 5 seconds cache expiry

  constructor(config: {
    baseUrl: string;
    timeout: number;
  }) {
    super(config);
  }

  /**
   * Helper method for cached instant queries
   * Returns cached data if backend is busy, otherwise fetches fresh data
   */
  private async getCachedInstantQuery<T extends BaseResponse>(
    cacheKey: string,
    endpoint: string
  ): Promise<ApiResponse<T>> {
    const now = Date.now();
    
    try {
      // Try to get fresh data from backend
      const response = await this.get<T>(endpoint);
      
      if (response.success && response.data) {
        // Cache the successful response with timestamp
        this.instantQueryCache.set(cacheKey, {
          data: response.data,
          timestamp: now
        });
        
        // Add timestamp to the response data
        const dataWithTimestamp = {
          ...response.data,
          timestamp: now,
          isStale: false
        };
        
        return {
          success: true,
          data: dataWithTimestamp as T
        };
      } else {
        // Backend returned error, try to return cached data
        return this.getCachedData<T>(cacheKey, now);
      }
    } catch (error) {
      // Backend is busy or unreachable, try to return cached data
      return this.getCachedData<T>(cacheKey, now);
    }
  }

  /**
   * Get cached data if available and not expired
   */
  private getCachedData<T extends BaseResponse>(cacheKey: string, now: number): ApiResponse<T> {
    const cached = this.instantQueryCache.get(cacheKey);
    
    if (cached && (now - cached.timestamp) < this.CACHE_EXPIRY_MS) {
      // Return cached data with stale flag
      const dataWithTimestamp = {
        ...cached.data,
        timestamp: cached.timestamp,
        isStale: true
      };
      
      return {
        success: true,
        data: dataWithTimestamp as T
      };
    }
    
    // No valid cache available
    return {
      success: false,
      data: undefined,
      error: {
        message: 'Backend busy and no recent cache available',
        code: '503'
      } as ApiError
    };
  }

  // ================================
  // System Information
  // ================================
  async getApiInfo(): Promise<ApiResponse<ApiInfo>> {
    return this.get<ApiInfo>('');
  }

  async getSoftwareVersion(): Promise<ApiResponse<SwVersionResponse>> {
    return this.get<SwVersionResponse>('get_sw_release_version');
  }

    // ================================
  // Configuration
  // ================================
  async getConfig(): Promise<ApiResponse<any>> {
    return this.get<any>('get_config');
  }

  async saveConfig(config: unknown, fileName: string = ''): Promise<ApiResponse<ConfigSaveData>> {
    const payload: ConfigSaveData = {
      rslt: 0,
      done: false,
      config,
      file_name: fileName
    };
    return this.post<ConfigSaveData>('save_config', payload);
  }

  async getConfigFiles(): Promise<ApiResponse<{ rslt: number; done: boolean; files: string[] }>> {
    return this.get<{ rslt: number; done: boolean; files: string[] }>('get_config_files');
  }

  // Deprecated: Use saveConfig instead
  async setConfig(config: unknown): Promise<ApiResponse<CmdRspRslt>> {
    console.warn('setConfig is deprecated. Use saveConfig instead.');
    return this.saveConfig(config, '') as Promise<ApiResponse<CmdRspRslt>>;
  }

  // ================================
  // Network and Initialization
  // ================================
  async initNetwork(): Promise<ApiResponse<CmdRspRslt>> {
    return this.reqAndWait<CmdRspRslt>('init_network', DEFAULT_PAYLOADS.ecat);
  }

  async initAxes(): Promise<ApiResponse<CmdRspRslt>> {
    return this.reqAndWait<CmdRspRslt>('init_axes', DEFAULT_PAYLOADS.motion);
  }

  async requestPreOp(): Promise<ApiResponse<CmdRspRslt>> {
    return this.reqAndWait<CmdRspRslt>('req_preop', DEFAULT_PAYLOADS.ecat);
  }

  async requestOp(): Promise<ApiResponse<CmdRspRslt>> {
    return this.reqAndWait<CmdRspRslt>('req_op', DEFAULT_PAYLOADS.ecat);
  }

  async getInterfaces(): Promise<ApiResponse<InterfacesData>> {
    return this.reqAndWait<InterfacesData>('get_interfaces', DEFAULT_PAYLOADS.network);
  }

  // ================================
  // Slave Management
  // ================================
  async getNumberOfSlaves(): Promise<ApiResponse<SlaveCountResponse>> {
    return this.reqAndWait<SlaveCountResponse>('get_number_of_slaves', DEFAULT_PAYLOADS.slaves);
  }

  // ================================
  // Axis Operations
  // ================================
  async axisServoOn(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.reqAndWait<AxisData>('axis_servo_on', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx });
  }

  async axisServoOff(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.reqAndWait<AxisData>('axis_servo_off', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx });
  }

  async axisMovePos(axisIdx: number, endPos: number): Promise<ApiResponse<AxisMovePosData>> {
    return this.reqAndWait<AxisMovePosData>('axis_move_pos', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx, end_pos: endPos });
  }

  async axisMoveVel(axisIdx: number, endVel: number): Promise<ApiResponse<AxisMoveVelData>> {
    return this.reqAndWait<AxisMoveVelData>('axis_move_vel', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx, end_vel: endVel });
  }

  async axisMoveRel(axisIdx: number, relPos: number): Promise<ApiResponse<AxisMoveRelData>> {
    return this.reqAndWait<AxisMoveRelData>('axis_move_rel', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx, rel_pos: relPos });
  }

  async axisWaitMotionDone(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.reqAndWait<AxisData>('axis_motion_done', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx, val: false });
  }

  async axisQuickStop(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.reqAndWait<AxisData>('axis_quick_stop', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx });
  }

  async axisClearAlarms(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.reqAndWait<AxisData>('axis_clear_alarms', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx });
  }

  async axisGetAlarms(axisIdx: number): Promise<ApiResponse<AxisAlarmsData>> {
    return this.reqAndWait<AxisAlarmsData>('axis_get_alarms', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx });
  }

  async axisZero(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.reqAndWait<AxisData>('axis_zero', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx });
  }

  async axisGetCurrPos(axisIdx: number): Promise<ApiResponse<AxisCurrPosData>> {
    return this.reqAndWait<AxisCurrPosData>('axis_get_curr_pos', { 
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx
    });
  }

  // New Axis Methods
  async axisWriteDigOut(axisIdx: number, bitOff: number, val: boolean): Promise<ApiResponse<AxisDigOutData>> {
    return this.reqAndWait<AxisDigOutData>('axis_write_dig_out', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx, bit_off: bitOff, val });
  }

  async axisSleep(axisIdx: number, tTot: number): Promise<ApiResponse<AxisSleepData>> {
    return this.reqAndWait<AxisSleepData>('axis_sleep', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx, t_tot: tTot });
  }

  async axisSetSpd(axisIdx: number): Promise<ApiResponse<AxisSpdPrcnData>> {
    return this.reqAndWait<AxisSpdPrcnData>('axis_set_spd', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx });
  }

  async axisGetSpd(axisIdx: number): Promise<ApiResponse<AxisSpdPrcnData>> {
    return this.reqAndWait<AxisSpdPrcnData>('axis_get_spd', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx });
  }

  // Missing Axis Routes
  async axisMoveHome(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.reqAndWait<AxisData>('axis_move_home', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx });
  }

  async axisReadDigIn(axisIdx: number, bitOff: number): Promise<ApiResponse<AxisDigOutData>> {
    return this.reqAndWait<AxisDigOutData>('axis_read_dig_in', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx, bit_off: bitOff, val: false });
  }

  async axisMotionDone(axisIdx: number): Promise<ApiResponse<AxisBoolData>> {
    return this.reqAndWait<AxisBoolData>('axis_motion_done', { ...DEFAULT_PAYLOADS.axis, axs_idx: axisIdx, val: false });
  }

  // ================================
  // Position Information
  // ================================
  async getAxisCurrentPosition(axisIdx: number): Promise<ApiResponse<AxisCurrPosData>> {
    return this.reqAndWait<AxisCurrPosData>('get_axis_curr_pos', { 
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
      curr_pos: 0
    });
  }

  async getGroupCurrentPosition(groupIdx: number): Promise<ApiResponse<GroupCurrPosData>> {
    return this.reqAndWait<GroupCurrPosData>('get_group_curr_pos', { 
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      joint_pos: [],
      world_pos: []
    });
  }

  // ================================
  // Group Operations
  // ================================
  async groupServoOn(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.reqAndWait<GroupData>('group_servo_on', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx });
  }

  async groupServoOff(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.reqAndWait<GroupData>('group_servo_off', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx });
  }

  async groupMovePos(groupIdx: number, endPos: number[], coordType: string): Promise<ApiResponse<GroupMovePosData>> {
    return this.reqAndWait<GroupMovePosData>('group_move_pos', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx, end_pos: endPos, coord_type: coordType });
  }

  async groupMoveRel(groupIdx: number, relPos: number[], coordType: string): Promise<ApiResponse<GroupMoveRelData>> {
    return this.reqAndWait<GroupMoveRelData>('group_move_rel', { 
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      rel_pos: relPos,
      coord_type: coordType
    });
  }

  // --------------------------------
  // Group End Effector Methods
  // --------------------------------
  async groupEndEffEngage(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.reqAndWait<GroupData>('group_end_eff_engage', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx });
  }

  async groupEndEffEject(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.reqAndWait<GroupData>('group_end_eff_eject', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx });
  }

  async groupEndEffClear(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.reqAndWait<GroupData>('group_end_eff_clear', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx });
  }

  async groupWaitMotionDone(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.reqAndWait<GroupData>('group_motion_done', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx, val: false });
  }

  async groupGetBgnPos(groupIdx: number, coordType: string): Promise<ApiResponse<GroupBgnPosData>> {
    return this.reqAndWait<GroupBgnPosData>('group_get_bgn_pos', { 
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx, 
      coord_type: coordType,
      bgn_pos: []
    });
  }

  async groupGetCurrPos(groupIdx: number): Promise<ApiResponse<GroupCurrPosData>> {
    return this.reqAndWait<GroupCurrPosData>('group_get_curr_pos', { 
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      joint_pos: [],
      world_pos: []
    });
  }

  async groupWriteDigOut(groupIdx: number, axisIdx: number, bitOff: number, val: boolean): Promise<ApiResponse<GroupDigOutData>> {
    return this.reqAndWait<GroupDigOutData>('group_write_dig_out', { 
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx, 
      axs_idx: axisIdx, 
      bit_off: bitOff, 
      val 
    });
  }

  async groupQuickStop(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.reqAndWait<GroupData>('group_quick_stop', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx });
  }

  async groupClearAlarms(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.reqAndWait<GroupData>('group_clear_alarms', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx });
  }

  async groupGetAlarms(groupIdx: number): Promise<ApiResponse<GroupAlarmsData>> {
    return this.reqAndWait<GroupAlarmsData>('group_get_alarms', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx });
  }

  async groupZero(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.reqAndWait<GroupData>('group_zero', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx });
  }

  async groupSleep(groupIdx: number, tTot: number): Promise<ApiResponse<GroupSleepData>> {
    return this.reqAndWait<GroupSleepData>('group_sleep', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx, t_tot: tTot });
  }

  async groupSetSpdPrcn(groupIdx: number, prcn: number): Promise<ApiResponse<GroupSpdPrcnData>> {
    return this.reqAndWait<GroupSpdPrcnData>('group_set_spd_prcn', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx, prcn });
  }

  async groupGetSpdPrcn(groupIdx: number): Promise<ApiResponse<GroupSpdPrcnData>> {
    return this.reqAndWait<GroupSpdPrcnData>('group_get_spd_prcn', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx });
  }

  // Missing Group Routes
  async groupMoveHome(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.reqAndWait<GroupData>('group_move_home', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx });
  }

  async groupMotionDone(groupIdx: number): Promise<ApiResponse<GroupBoolData>> {
    return this.reqAndWait<GroupBoolData>('group_motion_done', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx, val: false });
  }

  async clearAlarms(): Promise<ApiResponse<MotnCmdData>> {
    return this.reqAndWait<MotnCmdData>('clear_alarms', DEFAULT_PAYLOADS.motion);
  }

  async emergencyStop(): Promise<ApiResponse<MotnCmdData>> {
    return this.reqAndWait<MotnCmdData>('emergency_stop', DEFAULT_PAYLOADS.motion);
  }

  // ================================
  // Conveyor Operations
  // ================================
  async convSetSpd(convIdx: number, speed: number): Promise<ApiResponse<ConvSpdData>> {
    return this.reqAndWait<ConvSpdData>('conv_set_spd', { ...DEFAULT_PAYLOADS.conveyor, cnv_idx: convIdx, cnv_spd: speed });
  }

  async convCalibratePos(convIdx: number, camIdx: number): Promise<ApiResponse<ConvCamData>> {
    return this.reqAndWait<ConvCamData>('conv_calibrate_pos', { ...DEFAULT_PAYLOADS.base, cnv_idx: convIdx, cam_idx: camIdx });
  }

  async contCalibratePos(contIdx: number, camIdx: number): Promise<ApiResponse<ContCamData>> {
    return this.reqAndWait<ContCamData>('cont_calibrate_pos', { ...DEFAULT_PAYLOADS.base, cnt_idx: contIdx, cam_idx: camIdx });
  }
  
  async convCamCalibratePos(
    grpIdx: number = 0,
    convIdx: number = 0,
    camIdx: number = 0
  ): Promise<ApiResponse<ConvCamData>> {
    return this.reqAndWait<ConvCamData>(
      'conv_cam_calibrate_pos',
      {
        ...DEFAULT_PAYLOADS.base,
        grp_idx: grpIdx,
        cnv_idx: convIdx,
        cam_idx: camIdx
      }
    );
  }

  async contCamCalibratePos(
    grpIdx: number = 0,
    contIdx: number = 0,
    camIdx: number = 0
  ): Promise<ApiResponse<ContCamData>> {
    return this.reqAndWait<ContCamData>(
      'cont_cam_calibrate_pos',
      {
        ...DEFAULT_PAYLOADS.base,
        grp_idx: grpIdx,
        cnt_idx: contIdx,
        cam_idx: camIdx
      }
    );
  }

  async groupConvIntercept(
    groupIdx: number,
    convIdx: number,
    prtIdx: number,
    label: string,
    dropRz: number
  ): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.reqAndWait<GroupConvInterceptData>('group_conv_intercept', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx,
      label,
      drop_rz: dropRz
    });
  }

  groupContIntercept(
    groupIdx: number,
    contIdx: number,
    prtIdx: number,
    label: string,
    dropRz: number  
  ): Promise<ApiResponse<GroupContInterceptData>> {
    return this.reqAndWait<GroupContInterceptData>('group_cont_intercept', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnt_idx: contIdx,
      prt_idx: prtIdx,
      label,
      drop_rz: dropRz
    });
  }

  async groupConvDescend(groupIdx: number, convIdx: number, coordType: string): Promise<ApiResponse<GroupConvData>> {
    return this.reqAndWait<GroupConvData>('group_conv_descend', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx, cnv_idx: convIdx, coord_type: coordType });
  }

  async groupConvTrackPickup(groupIdx: number, convIdx: number, coordType: string): Promise<ApiResponse<GroupConvData>> {
    return this.reqAndWait<GroupConvData>('group_conv_track_pickup', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx, cnv_idx: convIdx, coord_type: coordType });
  }

  async groupConvTrackDropoff(groupIdx: number, convIdx: number, coordType: string): Promise<ApiResponse<GroupConvData>> {
    return this.reqAndWait<GroupConvData>('group_conv_track_dropoff', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx, cnv_idx: convIdx, coord_type: coordType });
  }

  async groupConvAscend(groupIdx: number, convIdx: number, coordType: string): Promise<ApiResponse<GroupConvData>> {
    return this.reqAndWait<GroupConvData>('group_conv_ascend', { ...DEFAULT_PAYLOADS.group, grp_idx: groupIdx, cnv_idx: convIdx, coord_type: coordType });
  }

  async groupConvPickup(groupIdx: number, convIdx: number, prtIdx: number, label: string, dropRz: number): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.reqAndWait<GroupConvInterceptData>('group_conv_pickup', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx,
      label,
      drop_rz: dropRz
    });
  }

  // Missing Conveyor Routes
  async groupConvInterceptPickup(groupIdx: number, convIdx: number, prtIdx: number, label: string, dropRz: number): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.reqAndWait<GroupConvInterceptData>('group_conv_intercept_pickup', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx,
      label,
      drop_rz: dropRz
    });
  }

  async groupConvInterceptDropoff(groupIdx: number, convIdx: number, prtIdx: number): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.reqAndWait<GroupConvInterceptData>('group_conv_intercept_dropoff', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx
    });
  }

  async groupConvDropoff(groupIdx: number, convIdx: number, prtIdx: number): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.reqAndWait<GroupConvInterceptData>('group_conv_dropoff', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx
    });
  }

  // ================================
  // Container Operations
  // ================================
  async groupContInterceptDropoff(groupIdx: number, cntIdx: number, prtIdx: number): Promise<ApiResponse<GroupContInterceptData>> {
    return this.reqAndWait<GroupContInterceptData>('group_cont_intercept_dropoff', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx
    });
  }

  async groupContInterceptPickup(groupIdx: number, cntIdx: number, prtIdx: number): Promise<ApiResponse<GroupContInterceptData>> {
    return this.reqAndWait<GroupContInterceptData>('group_cont_intercept_pickup', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx
    });
  }

  async groupContDescend(groupIdx: number, cntIdx: number): Promise<ApiResponse<GroupContData>> {
    return this.reqAndWait<GroupContData>('group_cont_descend', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx
    });
  }

  async groupContTrackDropoff(groupIdx: number, cntIdx: number): Promise<ApiResponse<GroupContData>> {
    return this.reqAndWait<GroupContData>('group_cont_track_dropoff', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx
    });
  }

  async groupContTrackPickup(groupIdx: number, cntIdx: number): Promise<ApiResponse<GroupContData>> {
    return this.reqAndWait<GroupContData>('group_cont_track_pickup', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx
    });
  }

  async groupContAscend(groupIdx: number, cntIdx: number): Promise<ApiResponse<GroupContData>> {
    return this.reqAndWait<GroupContData>('group_cont_ascend', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx
    });
  }

  async groupContDropoff(groupIdx: number, cntIdx: number, prtIdx: number): Promise<ApiResponse<GroupContInterceptData>> {
    return this.reqAndWait<GroupContInterceptData>('group_cont_dropoff', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx
    });
  }

  async groupContPickup(groupIdx: number, cntIdx: number, prtIdx: number): Promise<ApiResponse<GroupContInterceptData>> {
    return this.reqAndWait<GroupContInterceptData>('group_cont_pickup', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx
    });
  }

  async contSetEmpty(cntIdx: number): Promise<ApiResponse<ContData>> {
    return this.reqAndWait<ContData>('cont_set_empty', {
      cnt_idx: cntIdx
    });
  }

  async contSetFull(cntIdx: number, prtIdx: number): Promise<ApiResponse<ContPartData>> {
    return this.reqAndWait<ContPartData>('cont_set_full', {
      cnt_idx: cntIdx,
      prt_idx: prtIdx
    });
  }

  // Missing Container Routes
  async groupContInterceptPickupIdx(groupIdx: number, cntIdx: number, prtIdx: number, dropRz: number, iIdx: number, jIdx: number, kIdx: number): Promise<ApiResponse<GroupContPickupIdxData>> {
    return this.reqAndWait<GroupContPickupIdxData>('group_cont_intercept_pickup_idx', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx,
      drop_rz: dropRz,
      i_idx: iIdx,
      j_idx: jIdx,
      k_idx: kIdx
    });
  }

  async groupContPickupIdx(groupIdx: number, cntIdx: number, prtIdx: number, dropRz: number, iIdx: number, jIdx: number, kIdx: number): Promise<ApiResponse<GroupContPickupIdxData>> {
    return this.reqAndWait<GroupContPickupIdxData>('group_cont_pickup_idx', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx,
      drop_rz: dropRz,
      i_idx: iIdx,
      j_idx: jIdx,
      k_idx: kIdx
    });
  }

  async contNotEmpty(cntIdx: number): Promise<ApiResponse<ContBoolData>> {
    return this.reqAndWait<ContBoolData>('cont_not_empty', { cnt_idx: cntIdx, val: false });
  }

  async contNotFull(cntIdx: number, prtIdx: number): Promise<ApiResponse<ContPartBoolData>> {
    return this.reqAndWait<ContPartBoolData>('cont_not_full', { cnt_idx: cntIdx, prt_idx: prtIdx, val: false });
  }

  // ================================
  // Low-level Control Operations (COE)
  // ================================
  async coeWriteU8(slvIdx: number, index: number, subIndex: number, val: number): Promise<ApiResponse<CoeU8Data>> {
    return this.reqAndWait<CoeU8Data>('coe_wr_u8', { ...DEFAULT_PAYLOADS.coe, slv_idx: slvIdx, index, sub_index: subIndex, val }, COE_VALUE_REQ_OPTS);
  }

  async coeReadU8(slvIdx: number, index: number, subIndex: number): Promise<ApiResponse<CoeU8Data>> {
    return this.reqAndWait<CoeU8Data>('coe_rd_u8', { ...DEFAULT_PAYLOADS.coe, slv_idx: slvIdx, index, sub_index: subIndex, val: 0 }, COE_VALUE_REQ_OPTS);
  }

  async coeWriteU16(slvIdx: number, index: number, subIndex: number, val: number): Promise<ApiResponse<CoeU16Data>> {
    return this.reqAndWait<CoeU16Data>('coe_wr_u16', { ...DEFAULT_PAYLOADS.coe, slv_idx: slvIdx, index, sub_index: subIndex, val }, COE_VALUE_REQ_OPTS);
  }

  async coeReadU16(slvIdx: number, index: number, subIndex: number): Promise<ApiResponse<CoeU16Data>> {
    return this.reqAndWait<CoeU16Data>('coe_rd_u16', { ...DEFAULT_PAYLOADS.coe, slv_idx: slvIdx, index, sub_index: subIndex, val: 0 }, COE_VALUE_REQ_OPTS);
  }

  async coeWriteU32(slvIdx: number, index: number, subIndex: number, val: number): Promise<ApiResponse<CoeU32Data>> {
    return this.reqAndWait<CoeU32Data>('coe_wr_u32', { ...DEFAULT_PAYLOADS.coe, slv_idx: slvIdx, index, sub_index: subIndex, val }, COE_VALUE_REQ_OPTS);
  }

  async coeReadU32(slvIdx: number, index: number, subIndex: number): Promise<ApiResponse<CoeU32Data>> {
    return this.reqAndWait<CoeU32Data>('coe_rd_u32', { ...DEFAULT_PAYLOADS.coe, slv_idx: slvIdx, index, sub_index: subIndex, val: 0 }, COE_VALUE_REQ_OPTS);
  }

  async setCia402OpMode(slvIdx: number, opMode: number): Promise<ApiResponse<Cia402OpModeData>> {
    return this.reqAndWait<Cia402OpModeData>('set_cia402_op_mode', { ...DEFAULT_PAYLOADS.coe, slv_idx: slvIdx, op_mode: opMode });
  }

  // ================================
  // EtherCAT / CoE Metadata (Table Build)
  // ================================

  async getNumberOfCoeObjects(slvIdx: number): Promise<ApiResponse<CoeNumObjectsData>> {
    return this.reqAndWait<CoeNumObjectsData>('get_number_of_coe_objects', {
      ...DEFAULT_PAYLOADS.base,
      slv_idx: slvIdx,
      num_objects: 0xFFFF
    }, COE_META_REQ_OPTS);
  }

  async getCoeObjectInfoInst(slvIdx: number, objIdx: number, subIndex: number): Promise<ApiResponse<CoeObjInfoData>> {

    // old non inst api, was too slow
    //   return this.reqAndWait<CoeObjInfoData>('get_coe_object_info_inst', {
    //   ...DEFAULT_PAYLOADS.base,
    //   slv_idx: slvIdx,
    //   obj_idx: objIdx,
    //   sub_index: subIndex,
    //   index: 0xFFFF,
    //   base_data_type: '',
    //   name: '',
    //   access: '',
    //   elements: 0xFFFF
    // }, COE_META_REQ_OPTS);

    const cacheKey = `coe_object_info_${slvIdx}_${objIdx}_${subIndex}`;
    const endpoint = `get_coe_object_info_inst/${slvIdx}/${objIdx}/${subIndex}`;
    return this.getCachedInstantQuery<CoeObjInfoData>(cacheKey, endpoint);
  }
  // ================================
  // Instant Query Routes (GET with path params)
  // ✅ With caching: returns cached data if backend is busy
  // ================================
  async axisGetCurrPosInst(axisIdx: number): Promise<ApiResponse<AxisCurrPosData>> {
    const cacheKey = `axis_pos_${axisIdx}`;
    const endpoint = `axis_get_curr_pos_inst/${axisIdx}`;
    return this.getCachedInstantQuery<AxisCurrPosData>(cacheKey, endpoint);
  }

  async groupGetCurrPosInst(groupIdx: number): Promise<ApiResponse<GroupCurrPosData>> {
    const cacheKey = `group_pos_${groupIdx}`;
    const endpoint = `group_get_curr_pos_inst/${groupIdx}`;
    return this.getCachedInstantQuery<GroupCurrPosData>(cacheKey, endpoint);
  }

  async axisGetAlarmsInst(axisIdx: number): Promise<ApiResponse<AxisAlarmsData>> {
    const cacheKey = `axis_alarms_${axisIdx}`;
    const endpoint = `axis_get_alarms_inst/${axisIdx}`;
    return this.getCachedInstantQuery<AxisAlarmsData>(cacheKey, endpoint);
  }

  async groupGetAlarmsInst(groupIdx: number): Promise<ApiResponse<GroupAlarmsData>> {
    const cacheKey = `group_alarms_${groupIdx}`;
    const endpoint = `group_get_alarms_inst/${groupIdx}`;
    return this.getCachedInstantQuery<GroupAlarmsData>(cacheKey, endpoint);
  }

  async getStatusInst(): Promise<ApiResponse<StatusData>> {
    const cacheKey = 'controller_status';  // controller = robot controller backend
    const endpoint = 'get_status_inst';
    return this.getCachedInstantQuery<StatusData>(cacheKey, endpoint);
  }
}

// Create a function to initialize the server with custom configuration
let serverInstance: ServerApi | null = null;

// Default server configuration (moved from server-init.ts)
// TODO: Move this to a config file
const DEFAULT_CONFIG = {
  baseUrl: '/api',
  timeout: 5000
};

/**
 * Initialize the server with custom configuration
 * This should be called once at application startup
 */
export function initServer(config = DEFAULT_CONFIG) {
  logger.info('Initializing server with config:', config);
  serverInstance = new ServerApi(config);
  return serverInstance;
}

// Getter function to access the server instance
// This is the original getServer function
function getServer(): ServerApi {
  if (!serverInstance) {
    throw new Error('Server not initialized. Call initServer first.');
  }
  return serverInstance;
}

/**
 * Get the server instance
 * This will throw an error if the server has not been initialized
 */
export function getServerInstance() { return getServer(); }

/**
 * Get the current server instance configuration
 * based on the isSimulation store's value
 */
function getServerConfig(): ServerConfig {
    return {
        baseUrl: DEFAULT_CONFIG.baseUrl,
        timeout: DEFAULT_CONFIG.timeout,
    };
}

// Export the original getServer as a compatibility function
export { getServer };
