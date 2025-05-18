import type {
  ApiResponse,
  CmdRspRslt,
  AxisData,
  AxisCurrPosData,
  AxisMovePosPrcnData,
  AxisMoveVelPrcnData,
  AxisMoveRelPrcnData,
  AxisAlarmsData,
  GroupData,
  GroupMovePosPrcnData,
  GroupMoveRelPrcnData,
  GroupBgnPosData,
  GroupCurrPosData,
  GroupAlarmsData,
  ConvSpdData,
  GroupConvInterceptPrcnData,
  GroupConvPrcnData,
  CoeU8Data,
  CoeU16Data,
  CoeU32Data,
  Cia402OpModeData,
  SwVersionResponse,
  SlaveCountResponse,
} from './types';

import { BaseApi } from './base';
import { logger } from '../logger';
import { get } from 'svelte/store';
import { isSimulation } from '../stores/server';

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

  async axisMovePosPrcn(axisIdx: number, endPos: number, prcn: number): Promise<ApiResponse<AxisMovePosPrcnData>> {
    return this.post<AxisMovePosPrcnData>('axis_move_pos_prcn', { axs_idx: axisIdx, end_pos: endPos, prcn });
  }

  async axisMoveVelPrcn(axisIdx: number, endVel: number, prcn: number): Promise<ApiResponse<AxisMoveVelPrcnData>> {
    return this.post<AxisMoveVelPrcnData>('axis_move_vel_prcn', { axs_idx: axisIdx, end_vel: endVel, prcn });
  }

  async axisMoveRelPrcn(axisIdx: number, relPos: number, prcn: number): Promise<ApiResponse<AxisMoveRelPrcnData>> {
    return this.post<AxisMoveRelPrcnData>('axis_move_rel_prcn', { axs_idx: axisIdx, rel_pos: relPos, prcn });
  }

  async axisWaitMotionDone(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.post<AxisData>('AxisWaitMotionDone', { axs_idx: axisIdx });
  }

  async axisQuickStop(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.post<AxisData>('AxisQuickStop', { axs_idx: axisIdx });
  }

  async axisClearAlarms(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.post<AxisData>('AxisClearAlarms', { axs_idx: axisIdx });
  }

  async axisGetAlarms(axisIdx: number): Promise<ApiResponse<AxisAlarmsData>> {
    return this.get<AxisAlarmsData>('AxisGetAlarms', { axs_idx: axisIdx });
  }

  async axisZero(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.post<AxisData>('AxisZero', { axs_idx: axisIdx });
  }

  async axisGetCurrPos(axisIdx: number): Promise<ApiResponse<AxisCurrPosData>> {
    return this.get<AxisCurrPosData>('AxisGetCurrPos', { axs_idx: axisIdx });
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

  async groupMovePosPrcn(groupIdx: number, endPos: number[], coordType: string, prcn: number): Promise<ApiResponse<GroupMovePosPrcnData>> {
    return this.post<GroupMovePosPrcnData>('group_move_pos_prcn', { grp_idx: groupIdx, end_pos: endPos, coord_type: coordType, prcn });
  }

  async groupMoveRelPrcn(
    groupIdx: number, 
    relPos: number[], 
    coordType: string, 
    prcn: number,
    rslt: number = 0,
    done: boolean = false
  ): Promise<ApiResponse<GroupMoveRelPrcnData>> {
    return this.post<GroupMoveRelPrcnData>('group_move_rel_prcn', { 
      grp_idx: groupIdx, 
      rel_pos: relPos, 
      coord_type: coordType, 
      prcn,
      rslt,
      done
    });
  }

  async groupWaitMotionDone(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.post<GroupData>('GroupWaitMotionDone', { grp_idx: groupIdx });
  }

  async getGroupBgnPos(groupIdx: number, coordType: string): Promise<ApiResponse<GroupBgnPosData>> {
    return this.get<GroupBgnPosData>('get_group_bgn_pos', { grp_idx: groupIdx, coord_type: coordType });
  }

  async groupGetCurrPos(groupIdx: number): Promise<ApiResponse<GroupCurrPosData>> {
    return this.get<GroupCurrPosData>('GroupGetCurrPos', { grp_idx: groupIdx });
  }

  async groupQuickStop(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.post<GroupData>('GroupQuickStop', { grp_idx: groupIdx });
  }

  async groupClearAlarms(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.post<GroupData>('GroupClearAlarms', { grp_idx: groupIdx });
  }

  async groupGetAlarms(groupIdx: number): Promise<ApiResponse<GroupAlarmsData>> {
    return this.get<GroupAlarmsData>('GroupGetAlarms', { grp_idx: groupIdx });
  }

  async groupZero(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.post<GroupData>('GroupZero', { grp_idx: groupIdx });
  }

  async groupGetBgnPos(groupIdx: number, coordType: string): Promise<ApiResponse<GroupBgnPosData>> {
    return this.get<GroupBgnPosData>('GroupGetBgnPos', { grp_idx: groupIdx, coord_type: coordType });
  }

  // Conveyor Operations
  async convSetSpd(convIdx: number, speed: number): Promise<ApiResponse<ConvSpdData>> {
    return this.post<ConvSpdData>('ConvSetSpd', { cnv_idx: convIdx, spd: speed });
  }

  async groupConvInterceptPrcn(
    groupIdx: number,
    convIdx: number,
    prtIdx: number,
    label: string,
    dropRz: number,
    prcn: number
  ): Promise<ApiResponse<GroupConvInterceptPrcnData>> {
    return this.post<GroupConvInterceptPrcnData>('group_conv_intercept_prcn', {
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx,
      label,
      drop_rz: dropRz,
      prcn
    });
  }

  async groupConvDescendPrcn(groupIdx: number, convIdx: number, coordType: string, prcn: number): Promise<ApiResponse<GroupConvPrcnData>> {
    return this.post<GroupConvPrcnData>('group_conv_descend_prcn', { grp_idx: groupIdx, cnv_idx: convIdx, coord_type: coordType, prcn });
  }

  async groupConvTrackPrcn(groupIdx: number, convIdx: number, coordType: string, prcn: number): Promise<ApiResponse<GroupConvPrcnData>> {
    return this.post<GroupConvPrcnData>('group_conv_track_prcn', { grp_idx: groupIdx, cnv_idx: convIdx, coord_type: coordType, prcn });
  }

  async groupConvAscendPrcn(groupIdx: number, convIdx: number, coordType: string, prcn: number): Promise<ApiResponse<GroupConvPrcnData>> {
    return this.post<GroupConvPrcnData>('group_conv_ascend_prcn', { grp_idx: groupIdx, cnv_idx: convIdx, coord_type: coordType, prcn });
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

  async setCia402OpMode(slvIdx: number, mode: number): Promise<ApiResponse<Cia402OpModeData>> {
    return this.post<Cia402OpModeData>('set_cia402_op_mode', { slv_idx: slvIdx, mode });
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
 * based on the isSimulation store's value
 */
export function getServerInstance() {
  // Check if simulation mode is active from the store
  const simulationActive = get(isSimulation);
  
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
    const simulationActive = get(isSimulation);
    // ... rest of the function implementation ...
}

// Export the original getServer as a compatibility function
export { getServer };
