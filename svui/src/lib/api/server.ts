import type {
  ApiResponse,
  CmdRspRslt,
  AxisData,
  AxisCurrPosData,
  AxisMovePosData,
  AxisMoveVelData,
  AxisMoveRelData,
  AxisDigOutData,
  AxisAlarmsData,
  AxisSleepData,
  AxisSpdData,
  GroupData,
  GroupMovePosData,
  GroupMoveRelData,
  GroupDigOutData,
  GroupBgnPosData,
  GroupCurrPosData,
  GroupAlarmsData,
  GroupSleepData,
  GroupSpdPrcnData,
  MotnCmdData,
  ConvSpdData,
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
  ContData,
  ContPartData,
} from './types';

import { BaseApi } from './base';
import { logger } from '$lib/utils/logger';
import { get } from 'svelte/store';
import { systemStore } from '../stores/system';

/**
 * Server API implementation
 * Direct mappings to server endpoints
 */
class ServerApi extends BaseApi {
  constructor(config: {
    baseUrl: string;
    timeout: number;
    simulationMode: boolean;
  }) {
    super(config);
  }

  // System Information
  async getSoftwareVersion(): Promise<ApiResponse<SwVersionResponse>> {
    return this.get<SwVersionResponse>('get_sw_release_version');
  }

  // Configuration
  async getConfig(): Promise<ApiResponse<CmdRspRslt>> {
    return this.get<CmdRspRslt>('get_config');
  }

  async setConfig(config: unknown): Promise<ApiResponse<CmdRspRslt>> {
    return this.post<CmdRspRslt>('set_config', config);
  }

  // Network and Initialization
  async initNetwork(): Promise<ApiResponse<CmdRspRslt>> {
    return this.reqAndWait<CmdRspRslt>('init_network');
  }

  async initAxes(): Promise<ApiResponse<CmdRspRslt>> {
    return this.reqAndWait<CmdRspRslt>('init_axes');
  }

  async requestPreOp(): Promise<ApiResponse<CmdRspRslt>> {
    return this.reqAndWait<CmdRspRslt>('req_preop');
  }

  async requestOp(): Promise<ApiResponse<CmdRspRslt>> {
    return this.reqAndWait<CmdRspRslt>('req_op');
  }

  // Slave Management
  async getNumberOfSlaves(): Promise<ApiResponse<SlaveCountResponse>> {
    return this.get<SlaveCountResponse>('get_number_of_slaves');
  }

  // Axis Operations
  async axisServoOn(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.post<AxisData>('axis_servo_on', { axs_idx: axisIdx });
  }

  async axisServoOff(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.post<AxisData>('axis_servo_off', { axs_idx: axisIdx });
  }

  async axisMovePos(axisIdx: number, endPos: number): Promise<ApiResponse<AxisMovePosData>> {
    return this.post<AxisMovePosData>('axis_move_pos', { axs_idx: axisIdx, end_pos: endPos });
  }

  async axisMoveVel(axisIdx: number, endVel: number): Promise<ApiResponse<AxisMoveVelData>> {
    return this.post<AxisMoveVelData>('axis_move_vel', { axs_idx: axisIdx, end_vel: endVel });
  }

  async axisMoveRel(axisIdx: number, relPos: number): Promise<ApiResponse<AxisMoveRelData>> {
    return this.post<AxisMoveRelData>('axis_move_rel', { axs_idx: axisIdx, rel_pos: relPos });
  }

  async axisWaitMotionDone(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.post<AxisData>('axis_wait_motion_done', { axs_idx: axisIdx });
  }

  async axisQuickStop(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.post<AxisData>('axis_quick_stop', { axs_idx: axisIdx });
  }

  async axisClearAlarms(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.post<AxisData>('axis_clear_alarms', { axs_idx: axisIdx });
  }

  async axisGetAlarms(axisIdx: number): Promise<ApiResponse<AxisAlarmsData>> {
    return this.get<AxisAlarmsData>('axis_get_alarms', { axs_idx: axisIdx });
  }

  async axisZero(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.post<AxisData>('axis_zero', { axs_idx: axisIdx });
  }

  async axisGetCurrPos(axisIdx: number): Promise<ApiResponse<AxisCurrPosData>> {
    return this.get<AxisCurrPosData>('axis_get_curr_pos', { axs_idx: axisIdx });
  }

  // New Axis Methods
  async axisWriteDigOut(axisIdx: number, bitOff: number, val: boolean): Promise<ApiResponse<AxisDigOutData>> {
    return this.post<AxisDigOutData>('axis_write_dig_out', { axs_idx: axisIdx, bit_off: bitOff, val });
  }

  async axisSleep(axisIdx: number, tTot: number): Promise<ApiResponse<AxisSleepData>> {
    return this.post<AxisSleepData>('axis_sleep', { axs_idx: axisIdx, t_tot: tTot });
  }

  async axisSetSpd(axisIdx: number): Promise<ApiResponse<AxisSpdData>> {
    return this.post<AxisSpdData>('axis_set_spd', { axs_idx: axisIdx });
  }

  async axisGetSpd(axisIdx: number): Promise<ApiResponse<AxisSpdData>> {
    return this.get<AxisSpdData>('axis_get_spd', { axs_idx: axisIdx });
  }

  // Position Information
  async getAxisCurrentPosition(axisIdx: number): Promise<ApiResponse<AxisCurrPosData>> {
    return this.get<AxisCurrPosData>('get_axis_curr_pos', { axs_idx: axisIdx });
  }

  async getGroupCurrentPosition(groupIdx: number): Promise<ApiResponse<GroupCurrPosData>> {
    return this.get<GroupCurrPosData>('get_group_curr_pos', { grp_idx: groupIdx });
  }

  // Group Operations
  async groupServoOn(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.post<GroupData>('group_servo_on', { grp_idx: groupIdx });
  }

  async groupServoOff(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.post<GroupData>('group_servo_off', { grp_idx: groupIdx });
  }

  async groupMovePos(groupIdx: number, endPos: number[], coordType: string): Promise<ApiResponse<GroupMovePosData>> {
    return this.post<GroupMovePosData>('group_move_pos', { grp_idx: groupIdx, end_pos: endPos, coord_type: coordType });
  }

  async groupMoveRel(
    groupIdx: number, 
    relPos: number[], 
    coordType: string,
    rslt: number = 0,
    done: boolean = false
  ): Promise<ApiResponse<GroupMoveRelData>> {
    return this.post<GroupMoveRelData>('group_move_rel', { 
      grp_idx: groupIdx, 
      rel_pos: relPos, 
      coord_type: coordType,
      rslt,
      done
    });
  }

  // New Group End Effector Methods
  async groupEndEffEngage(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.post<GroupData>('group_end_eff_engage', { grp_idx: groupIdx });
  }

  async groupEndEffEject(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.post<GroupData>('group_end_eff_eject', { grp_idx: groupIdx });
  }

  async groupEndEffClear(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.post<GroupData>('group_end_eff_clear', { grp_idx: groupIdx });
  }

  async groupWaitMotionDone(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.post<GroupData>('group_wait_motion_done', { grp_idx: groupIdx });
  }

  async groupGetBgnPos(groupIdx: number, coordType: string): Promise<ApiResponse<GroupBgnPosData>> {
    return this.get<GroupBgnPosData>('group_get_bgn_pos', { grp_idx: groupIdx, coord_type: coordType });
  }

  async groupGetCurrPos(groupIdx: number): Promise<ApiResponse<GroupCurrPosData>> {
    return this.get<GroupCurrPosData>('group_get_curr_pos', { grp_idx: groupIdx });
  }

  async groupWriteDigOut(groupIdx: number, axisIdx: number, bitOff: number, val: boolean): Promise<ApiResponse<GroupDigOutData>> {
    return this.post<GroupDigOutData>('group_write_dig_out', { 
      grp_idx: groupIdx, 
      axs_idx: axisIdx, 
      bit_off: bitOff, 
      val 
    });
  }

  async groupQuickStop(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.post<GroupData>('group_quick_stop', { grp_idx: groupIdx });
  }

  async groupClearAlarms(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.post<GroupData>('group_clear_alarms', { grp_idx: groupIdx });
  }

  async groupGetAlarms(groupIdx: number): Promise<ApiResponse<GroupAlarmsData>> {
    return this.get<GroupAlarmsData>('group_get_alarms', { grp_idx: groupIdx });
  }

  async groupZero(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.post<GroupData>('group_zero', { grp_idx: groupIdx });
  }

  async groupSleep(groupIdx: number, tTot: number): Promise<ApiResponse<GroupSleepData>> {
    return this.post<GroupSleepData>('group_sleep', { grp_idx: groupIdx, t_tot: tTot });
  }

  async groupSetSpdPrcn(groupIdx: number, prcn: number): Promise<ApiResponse<GroupSpdPrcnData>> {
    return this.post<GroupSpdPrcnData>('group_set_spd_prcn', { grp_idx: groupIdx, prcn });
  }

  async groupGetSpdPrcn(groupIdx: number): Promise<ApiResponse<GroupSpdPrcnData>> {
    return this.get<GroupSpdPrcnData>('group_get_spd_prcn', { grp_idx: groupIdx });
  }

  async clearAlarms(): Promise<ApiResponse<MotnCmdData>> {
    return this.post<MotnCmdData>('clear_alarms', {});
  }

  async emergencyStop(): Promise<ApiResponse<MotnCmdData>> {
    return this.post<MotnCmdData>('emergency_stop', {});
  }

  // Conveyor Operations
  async convSetSpd(convIdx: number, speed: number): Promise<ApiResponse<ConvSpdData>> {
    return this.post<ConvSpdData>('conv_set_spd', { cnv_idx: convIdx, cnv_spd: speed });
  }

  async groupConvIntercept(
    groupIdx: number,
    convIdx: number,
    prtIdx: number,
    label: string,
    dropRz: number
  ): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.post<GroupConvInterceptData>('group_conv_intercept', {
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx,
      label,
      drop_rz: dropRz
    });
  }

  async groupConvDescend(groupIdx: number, convIdx: number, coordType: string): Promise<ApiResponse<GroupConvData>> {
    return this.post<GroupConvData>('group_conv_descend', { grp_idx: groupIdx, cnv_idx: convIdx, coord_type: coordType });
  }

  async groupConvTrackPickup(groupIdx: number, convIdx: number, coordType: string): Promise<ApiResponse<GroupConvData>> {
    return this.post<GroupConvData>('group_conv_track_pickup', { grp_idx: groupIdx, cnv_idx: convIdx, coord_type: coordType });
  }

  async groupConvTrackDropoff(groupIdx: number, convIdx: number, coordType: string): Promise<ApiResponse<GroupConvData>> {
    return this.post<GroupConvData>('group_conv_track_dropoff', { grp_idx: groupIdx, cnv_idx: convIdx, coord_type: coordType });
  }

  async groupConvAscend(groupIdx: number, convIdx: number, coordType: string): Promise<ApiResponse<GroupConvData>> {
    return this.post<GroupConvData>('group_conv_ascend', { grp_idx: groupIdx, cnv_idx: convIdx, coord_type: coordType });
  }

  async groupConvPickup(groupIdx: number, convIdx: number, prtIdx: number, label: string, dropRz: number): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.post<GroupConvInterceptData>('group_conv_pickup', {
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx,
      label,
      drop_rz: dropRz
    });
  }

  // Container Operations
  async groupContInterceptDropoff(groupIdx: number, cntIdx: number, prtIdx: number): Promise<ApiResponse<GroupContInterceptData>> {
    return this.post<GroupContInterceptData>('group_cont_intercept_dropoff', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx
    });
  }

  async groupContInterceptPickup(groupIdx: number, cntIdx: number, prtIdx: number): Promise<ApiResponse<GroupContInterceptData>> {
    return this.post<GroupContInterceptData>('group_cont_intercept_pickup', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx
    });
  }

  async groupContDescend(groupIdx: number, cntIdx: number): Promise<ApiResponse<GroupContData>> {
    return this.post<GroupContData>('group_cont_descend', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx
    });
  }

  async groupContTrackDropoff(groupIdx: number, cntIdx: number): Promise<ApiResponse<GroupContData>> {
    return this.post<GroupContData>('group_cont_track_dropoff', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx
    });
  }

  async groupContTrackPickup(groupIdx: number, cntIdx: number): Promise<ApiResponse<GroupContData>> {
    return this.post<GroupContData>('group_cont_track_pickup', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx
    });
  }

  async groupContAscend(groupIdx: number, cntIdx: number): Promise<ApiResponse<GroupContData>> {
    return this.post<GroupContData>('group_cont_ascend', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx
    });
  }

  async groupContDropoff(groupIdx: number, cntIdx: number, prtIdx: number): Promise<ApiResponse<GroupContInterceptData>> {
    return this.post<GroupContInterceptData>('group_cont_dropoff', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx
    });
  }

  async groupContPickup(groupIdx: number, cntIdx: number, prtIdx: number): Promise<ApiResponse<GroupContInterceptData>> {
    return this.post<GroupContInterceptData>('group_cont_pickup', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx
    });
  }

  async contSetEmpty(cntIdx: number): Promise<ApiResponse<ContData>> {
    return this.post<ContData>('cont_set_empty', {
      cnt_idx: cntIdx
    });
  }

  async contSetFull(cntIdx: number, prtIdx: number): Promise<ApiResponse<ContPartData>> {
    return this.post<ContPartData>('cont_set_full', {
      cnt_idx: cntIdx,
      prt_idx: prtIdx
    });
  }

  // Low-level Control Operations
  async coeWriteU8(slvIdx: number, index: number, subIndex: number, val: number): Promise<ApiResponse<CoeU8Data>> {
    return this.post<CoeU8Data>('coe_wr_u8', { slv_idx: slvIdx, index, sub_index: subIndex, val });
  }

  async coeReadU8(slvIdx: number, index: number, subIndex: number): Promise<ApiResponse<CoeU8Data>> {
    return this.get<CoeU8Data>('coe_rd_u8', { slv_idx: slvIdx, index, sub_index: subIndex });
  }

  async coeWriteU16(slvIdx: number, index: number, subIndex: number, val: number): Promise<ApiResponse<CoeU16Data>> {
    return this.post<CoeU16Data>('coe_wr_u16', { slv_idx: slvIdx, index, sub_index: subIndex, val });
  }

  async coeReadU16(slvIdx: number, index: number, subIndex: number): Promise<ApiResponse<CoeU16Data>> {
    return this.get<CoeU16Data>('coe_rd_u16', { slv_idx: slvIdx, index, sub_index: subIndex });
  }

  async coeWriteU32(slvIdx: number, index: number, subIndex: number, val: number): Promise<ApiResponse<CoeU32Data>> {
    return this.post<CoeU32Data>('coe_wr_u32', { slv_idx: slvIdx, index, sub_index: subIndex, val });
  }

  async coeReadU32(slvIdx: number, index: number, subIndex: number): Promise<ApiResponse<CoeU32Data>> {
    return this.get<CoeU32Data>('coe_rd_u32', { slv_idx: slvIdx, index, sub_index: subIndex });
  }

  async setCia402OpMode(slvIdx: number, opMode: number): Promise<ApiResponse<Cia402OpModeData>> {
    return this.post<Cia402OpModeData>('set_cia402_op_mode', { slv_idx: slvIdx, op_mode: opMode });
  }
}

// Create a function to initialize the server with custom configuration
let serverInstance: ServerApi | null = null;

// Default server configuration (moved from server-init.ts)
const DEFAULT_CONFIG = {
  baseUrl: 'http://localhost:5000',
  timeout: 5000,
  simulationMode: false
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
 * 
 * This function acts as a factory method that returns either a live or simulated server
 * based on the systemStore's isSimulationMode value
 */
export function getServerInstance() {
  // Check if simulation mode is active from the store
  const simulationActive = get(systemStore).isSimulationMode;
  
  // Get the server instance
  const server = getServer();
  
  // Update the server's simulation mode to match the current store value
  if (server.simulationMode !== simulationActive) {
    logger.info(`Updating server simulation mode to: ${simulationActive}`);
    server.simulationMode = simulationActive;
  }
  
  return server;
}

/**
 * Get the current server instance configuration
 * based on the isSimulation store's value
 */
function getServerConfig(): ServerConfig {
    const simulationActive = get(systemStore).isSimulationMode;
    return {
        baseUrl: DEFAULT_CONFIG.baseUrl,
        timeout: DEFAULT_CONFIG.timeout,
        simulationMode: simulationActive
    };
}

// Export the original getServer as a compatibility function
export { getServer };
