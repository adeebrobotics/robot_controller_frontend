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
  GroupContInterceptData,
  GroupContData,
  GroupContPickupIdxData,
  ContData,
  ContPartData,
  ContBoolData,
  ContPartBoolData,
  ApiInfo,
  InterfacesData,
  StatusData,
  ConfigSaveData,
  CoeNumObjectsData,
  CoeObjInfoData,
} from './types';

import { BaseApi } from './base';
import { logger } from '../utils/logger';
import { TelemetryApi } from './telemetry.api';
import { MotionApi } from './motion.api';
import { ControlApi } from './control.api';
import { ConfigApi } from './config.api';
import { SystemApi } from './system.api';
import { WorkcellApi } from './workcell.api';

/**
 * Server API facade
 * Composes domain-specific API clients into a unified interface for 100% backwards compatibility.
 */
export class ServerApi extends BaseApi {
  public readonly telemetry: TelemetryApi;
  public readonly motion: MotionApi;
  public readonly control: ControlApi;
  public readonly configApi: ConfigApi;
  public readonly system: SystemApi;
  public readonly workcell: WorkcellApi;

  constructor(config: { baseUrl: string; timeout: number }) {
    super(config);
    this.telemetry = new TelemetryApi(this);
    this.motion = new MotionApi(this);
    this.control = new ControlApi(this);
    this.configApi = new ConfigApi(this);
    this.system = new SystemApi(this);
    this.workcell = new WorkcellApi(this);
  }

  // ================================
  // System Information & Lifecycle
  // ================================

  async getApiInfo(): Promise<ApiResponse<ApiInfo>> {
    return this.system.getApiInfo();
  }

  async getSoftwareVersion(): Promise<ApiResponse<SwVersionResponse>> {
    return this.system.getSoftwareVersion();
  }

  async resetController(): Promise<ApiResponse<CmdRspRslt>> {
    return this.system.resetController();
  }

  // ================================
  // Configuration
  // ================================

  async getConfig(): Promise<ApiResponse<any>> {
    return this.configApi.getConfig();
  }

  async saveConfig(config: unknown, fileName: string = ''): Promise<ApiResponse<ConfigSaveData>> {
    return this.configApi.saveConfig(config, fileName);
  }

  async getConfigFiles(): Promise<ApiResponse<{ rslt: number; done: boolean; files: string[] }>> {
    return this.configApi.getConfigFiles();
  }

  // ================================
  // Network and Initialization
  // ================================

  async initNetwork(): Promise<ApiResponse<CmdRspRslt>> {
    return this.system.initNetwork();
  }

  async initAxes(): Promise<ApiResponse<CmdRspRslt>> {
    return this.system.initAxes();
  }

  async requestPreOp(): Promise<ApiResponse<CmdRspRslt>> {
    return this.system.requestPreOp();
  }

  async requestOp(): Promise<ApiResponse<CmdRspRslt>> {
    return this.system.requestOp();
  }

  async getInterfaces(): Promise<ApiResponse<InterfacesData>> {
    return this.system.getInterfaces();
  }

  // ================================
  // Slave Management
  // ================================

  async getNumberOfSlaves(): Promise<ApiResponse<SlaveCountResponse>> {
    return this.system.getNumberOfSlaves();
  }

  // ================================
  // Axis Operations
  // ================================

  async axisServoOn(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.control.axisServoOn(axisIdx);
  }

  async axisServoOff(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.control.axisServoOff(axisIdx);
  }

  async axisMovePos(axisIdx: number, endPos: number): Promise<ApiResponse<AxisMovePosData>> {
    return this.motion.axisMovePos(axisIdx, endPos);
  }

  async axisMoveVel(axisIdx: number, endVel: number): Promise<ApiResponse<AxisMoveVelData>> {
    return this.motion.axisMoveVel(axisIdx, endVel);
  }

  async axisMoveRel(axisIdx: number, relPos: number): Promise<ApiResponse<AxisMoveRelData>> {
    return this.motion.axisMoveRel(axisIdx, relPos);
  }

  async axisMotionDone(axisIdx: number): Promise<ApiResponse<AxisBoolData>> {
    return this.motion.axisMotionDone(axisIdx);
  }

  async axisQuickStop(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.motion.axisQuickStop(axisIdx);
  }

  async axisClearAlarms(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.control.axisClearAlarms(axisIdx);
  }

  async axisGetAlarms(axisIdx: number): Promise<ApiResponse<AxisAlarmsData>> {
    return this.control.axisGetAlarms(axisIdx);
  }

  async axisZero(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.control.axisZero(axisIdx);
  }

  async axisGetCurrPos(axisIdx: number): Promise<ApiResponse<AxisCurrPosData>> {
    return this.telemetry.getAxisCurrentPosition(axisIdx);
  }

  async axisWriteDigOut(
    axisIdx: number,
    bitOff: number,
    val: boolean
  ): Promise<ApiResponse<AxisDigOutData>> {
    return this.control.axisWriteDigOut(axisIdx, bitOff, val);
  }

  async axisSleep(axisIdx: number, tTot: number): Promise<ApiResponse<AxisSleepData>> {
    return this.motion.axisSleep(axisIdx, tTot);
  }

  async axisSetSpd(axisIdx: number): Promise<ApiResponse<AxisSpdPrcnData>> {
    return this.motion.axisSetSpd(axisIdx);
  }

  async axisGetSpd(axisIdx: number): Promise<ApiResponse<AxisSpdPrcnData>> {
    return this.motion.axisGetSpd(axisIdx);
  }

  async axisMoveHome(axisIdx: number): Promise<ApiResponse<AxisData>> {
    return this.motion.axisMoveHome(axisIdx);
  }

  async axisReadDigIn(axisIdx: number, bitOff: number): Promise<ApiResponse<AxisDigOutData>> {
    return this.control.axisReadDigIn(axisIdx, bitOff);
  }

  // ================================
  // Position Information
  // ================================

  async getAxisCurrentPosition(axisIdx: number): Promise<ApiResponse<AxisCurrPosData>> {
    return this.telemetry.getAxisCurrentPosition(axisIdx);
  }

  async getGroupCurrentPosition(groupIdx: number): Promise<ApiResponse<GroupCurrPosData>> {
    return this.telemetry.getGroupCurrentPosition(groupIdx);
  }

  // ================================
  // Group Operations
  // ================================

  async groupServoOn(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.control.groupServoOn(groupIdx);
  }

  async groupServoOff(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.control.groupServoOff(groupIdx);
  }

  async groupMovePos(
    groupIdx: number,
    endPos: number[],
    coordType: string
  ): Promise<ApiResponse<GroupMovePosData>> {
    return this.motion.groupMovePos(groupIdx, endPos, coordType);
  }

  async groupMoveRel(
    groupIdx: number,
    relPos: number[],
    coordType: string
  ): Promise<ApiResponse<GroupMoveRelData>> {
    return this.motion.groupMoveRel(groupIdx, relPos, coordType);
  }

  async groupEndEffEngage(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.control.groupEndEffEngage(groupIdx);
  }

  async groupEndEffEject(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.control.groupEndEffEject(groupIdx);
  }

  async groupEndEffClear(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.control.groupEndEffClear(groupIdx);
  }

  async groupMotionDone(groupIdx: number): Promise<ApiResponse<GroupBoolData>> {
    return this.motion.groupMotionDone(groupIdx);
  }

  async groupGetBgnPos(
    groupIdx: number,
    coordType: string
  ): Promise<ApiResponse<GroupBgnPosData>> {
    return this.motion.groupGetBgnPos(groupIdx, coordType);
  }

  async groupGetCurrPos(groupIdx: number): Promise<ApiResponse<GroupCurrPosData>> {
    return this.telemetry.getGroupCurrentPosition(groupIdx);
  }

  async groupWriteDigOut(
    groupIdx: number,
    axisIdx: number,
    bitOff: number,
    val: boolean
  ): Promise<ApiResponse<GroupDigOutData>> {
    return this.control.groupWriteDigOut(groupIdx, axisIdx, bitOff, val);
  }

  async groupQuickStop(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.motion.groupQuickStop(groupIdx);
  }

  async groupClearAlarms(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.control.groupClearAlarms(groupIdx);
  }

  async groupGetAlarms(groupIdx: number): Promise<ApiResponse<GroupAlarmsData>> {
    return this.control.groupGetAlarms(groupIdx);
  }

  async groupZero(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.control.groupZero(groupIdx);
  }

  async groupSleep(groupIdx: number, tTot: number): Promise<ApiResponse<GroupSleepData>> {
    return this.motion.groupSleep(groupIdx, tTot);
  }

  async groupSetSpdPrcn(groupIdx: number, prcn: number): Promise<ApiResponse<GroupSpdPrcnData>> {
    return this.motion.groupSetSpdPrcn(groupIdx, prcn);
  }

  async groupGetSpdPrcn(groupIdx: number): Promise<ApiResponse<GroupSpdPrcnData>> {
    return this.motion.groupGetSpdPrcn(groupIdx);
  }

  async groupMoveHome(groupIdx: number): Promise<ApiResponse<GroupData>> {
    return this.motion.groupMoveHome(groupIdx);
  }

  async clearAlarms(): Promise<ApiResponse<MotnCmdData>> {
    return this.motion.clearAlarms();
  }

  async emergencyStop(): Promise<ApiResponse<MotnCmdData>> {
    return this.motion.emergencyStop();
  }

  // ================================
  // Conveyor Operations
  // ================================

  async convSetSpd(convIdx: number, speed: number): Promise<ApiResponse<ConvSpdData>> {
    return this.workcell.convSetSpd(convIdx, speed);
  }

  async convGetSpd(convIdx: number): Promise<ApiResponse<ConvSpdData>> {
    return this.workcell.convGetSpd(convIdx);
  }

  async convCalibratePos(convIdx: number, camIdx: number): Promise<ApiResponse<ConvCamData>> {
    return this.workcell.convCalibratePos(convIdx, camIdx);
  }

  async contCalibratePos(contIdx: number, camIdx: number): Promise<ApiResponse<ContCamData>> {
    return this.workcell.contCalibratePos(contIdx, camIdx);
  }

  async convCamCalibratePos(
    grpIdx: number = 0,
    convIdx: number = 0,
    camIdx: number = 0
  ): Promise<ApiResponse<ConvCamData>> {
    return this.workcell.convCamCalibratePos(grpIdx, convIdx, camIdx);
  }

  async contCamCalibratePos(
    grpIdx: number = 0,
    contIdx: number = 0,
    camIdx: number = 0
  ): Promise<ApiResponse<ContCamData>> {
    return this.workcell.contCamCalibratePos(grpIdx, contIdx, camIdx);
  }

  async groupConvIntercept(
    groupIdx: number,
    convIdx: number,
    prtIdx: number,
    label: string,
    dropRz: number
  ): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.workcell.groupConvIntercept(groupIdx, convIdx, prtIdx, label, dropRz);
  }

  async groupContIntercept(
    groupIdx: number,
    contIdx: number,
    prtIdx: number,
    label: string,
    dropRz: number
  ): Promise<ApiResponse<GroupContInterceptData>> {
    return this.workcell.groupContIntercept(groupIdx, contIdx, prtIdx, label, dropRz);
  }

  async groupConvDescend(
    groupIdx: number,
    convIdx: number,
    coordType: string
  ): Promise<ApiResponse<GroupConvData>> {
    return this.workcell.groupConvDescend(groupIdx, convIdx, coordType);
  }

  async groupConvTrackPickup(
    groupIdx: number,
    convIdx: number,
    coordType: string
  ): Promise<ApiResponse<GroupConvData>> {
    return this.workcell.groupConvTrackPickup(groupIdx, convIdx, coordType);
  }

  async groupConvTrackDropoff(
    groupIdx: number,
    convIdx: number,
    coordType: string
  ): Promise<ApiResponse<GroupConvData>> {
    return this.workcell.groupConvTrackDropoff(groupIdx, convIdx, coordType);
  }

  async groupConvAscend(
    groupIdx: number,
    convIdx: number,
    coordType: string
  ): Promise<ApiResponse<GroupConvData>> {
    return this.workcell.groupConvAscend(groupIdx, convIdx, coordType);
  }

  async groupConvPickup(
    groupIdx: number,
    convIdx: number,
    prtIdx: number,
    label: string,
    dropRz: number
  ): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.workcell.groupConvPickup(groupIdx, convIdx, prtIdx, label, dropRz);
  }

  async groupConvInterceptPickup(
    groupIdx: number,
    convIdx: number,
    prtIdx: number,
    label: string,
    dropRz: number
  ): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.workcell.groupConvInterceptPickup(groupIdx, convIdx, prtIdx, label, dropRz);
  }

  async groupConvInterceptDropoff(
    groupIdx: number,
    convIdx: number,
    prtIdx: number
  ): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.workcell.groupConvInterceptDropoff(groupIdx, convIdx, prtIdx);
  }

  async groupConvDropoff(
    groupIdx: number,
    convIdx: number,
    prtIdx: number
  ): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.workcell.groupConvDropoff(groupIdx, convIdx, prtIdx);
  }

  // ================================
  // Container Operations
  // ================================

  async groupContInterceptDropoff(
    groupIdx: number,
    cntIdx: number,
    prtIdx: number
  ): Promise<ApiResponse<GroupContInterceptData>> {
    return this.workcell.groupContInterceptDropoff(groupIdx, cntIdx, prtIdx);
  }

  async groupContInterceptPickup(
    groupIdx: number,
    cntIdx: number,
    prtIdx: number
  ): Promise<ApiResponse<GroupContInterceptData>> {
    return this.workcell.groupContInterceptPickup(groupIdx, cntIdx, prtIdx);
  }

  async groupContDescend(
    groupIdx: number,
    cntIdx: number
  ): Promise<ApiResponse<GroupContData>> {
    return this.workcell.groupContDescend(groupIdx, cntIdx);
  }

  async groupContTrackDropoff(
    groupIdx: number,
    cntIdx: number
  ): Promise<ApiResponse<GroupContData>> {
    return this.workcell.groupContTrackDropoff(groupIdx, cntIdx);
  }

  async groupContTrackPickup(
    groupIdx: number,
    cntIdx: number
  ): Promise<ApiResponse<GroupContData>> {
    return this.workcell.groupContTrackPickup(groupIdx, cntIdx);
  }

  async groupContAscend(
    groupIdx: number,
    cntIdx: number
  ): Promise<ApiResponse<GroupContData>> {
    return this.workcell.groupContAscend(groupIdx, cntIdx);
  }

  async groupContDropoff(
    groupIdx: number,
    cntIdx: number,
    prtIdx: number
  ): Promise<ApiResponse<GroupContInterceptData>> {
    return this.workcell.groupContDropoff(groupIdx, cntIdx, prtIdx);
  }

  async groupContPickup(
    groupIdx: number,
    cntIdx: number,
    prtIdx: number
  ): Promise<ApiResponse<GroupContInterceptData>> {
    return this.workcell.groupContPickup(groupIdx, cntIdx, prtIdx);
  }

  async contSetEmpty(cntIdx: number): Promise<ApiResponse<ContData>> {
    return this.workcell.contSetEmpty(cntIdx);
  }

  async contSetFull(cntIdx: number, prtIdx: number): Promise<ApiResponse<ContPartData>> {
    return this.workcell.contSetFull(cntIdx, prtIdx);
  }

  async groupContInterceptPickupIdx(
    groupIdx: number,
    cntIdx: number,
    prtIdx: number,
    dropRz: number,
    iIdx: number,
    jIdx: number,
    kIdx: number
  ): Promise<ApiResponse<GroupContPickupIdxData>> {
    return this.workcell.groupContInterceptPickupIdx(
      groupIdx,
      cntIdx,
      prtIdx,
      dropRz,
      iIdx,
      jIdx,
      kIdx
    );
  }

  async groupContPickupIdx(
    groupIdx: number,
    cntIdx: number,
    prtIdx: number,
    dropRz: number,
    iIdx: number,
    jIdx: number,
    kIdx: number
  ): Promise<ApiResponse<GroupContPickupIdxData>> {
    return this.workcell.groupContPickupIdx(
      groupIdx,
      cntIdx,
      prtIdx,
      dropRz,
      iIdx,
      jIdx,
      kIdx
    );
  }

  async contNotEmpty(cntIdx: number): Promise<ApiResponse<ContBoolData>> {
    return this.workcell.contNotEmpty(cntIdx);
  }

  async contNotFull(cntIdx: number, prtIdx: number): Promise<ApiResponse<ContPartBoolData>> {
    return this.workcell.contNotFull(cntIdx, prtIdx);
  }

  // ================================
  // Low-level Control Operations (COE)
  // ================================

  async coeWriteU8(
    slvIdx: number,
    index: number,
    subIndex: number,
    val: number
  ): Promise<ApiResponse<CoeU8Data>> {
    return this.system.coeWriteU8(slvIdx, index, subIndex, val);
  }

  async coeReadU8(
    slvIdx: number,
    index: number,
    subIndex: number
  ): Promise<ApiResponse<CoeU8Data>> {
    return this.system.coeReadU8(slvIdx, index, subIndex);
  }

  async coeWriteU16(
    slvIdx: number,
    index: number,
    subIndex: number,
    val: number
  ): Promise<ApiResponse<CoeU16Data>> {
    return this.system.coeWriteU16(slvIdx, index, subIndex, val);
  }

  async coeReadU16(
    slvIdx: number,
    index: number,
    subIndex: number
  ): Promise<ApiResponse<CoeU16Data>> {
    return this.system.coeReadU16(slvIdx, index, subIndex);
  }

  async coeWriteU32(
    slvIdx: number,
    index: number,
    subIndex: number,
    val: number
  ): Promise<ApiResponse<CoeU32Data>> {
    return this.system.coeWriteU32(slvIdx, index, subIndex, val);
  }

  async coeReadU32(
    slvIdx: number,
    index: number,
    subIndex: number
  ): Promise<ApiResponse<CoeU32Data>> {
    return this.system.coeReadU32(slvIdx, index, subIndex);
  }

  async setCia402OpMode(slvIdx: number, opMode: number): Promise<ApiResponse<Cia402OpModeData>> {
    return this.system.setCia402OpMode(slvIdx, opMode);
  }

  // ================================
  // EtherCAT / CoE Metadata (Table Build)
  // ================================

  async getNumberOfCoeObjects(slvIdx: number): Promise<ApiResponse<CoeNumObjectsData>> {
    return this.system.getNumberOfCoeObjects(slvIdx);
  }

  async getCoeObjectInfoInst(
    slvIdx: number,
    objIdx: number,
    subIndex: number
  ): Promise<ApiResponse<CoeObjInfoData>> {
    return this.system.getCoeObjectInfoInst(slvIdx, objIdx, subIndex);
  }

  // ================================
  // Instant Query Routes (Telemetry)
  // ================================

  async axisGetCurrPosInst(axisIdx: number): Promise<ApiResponse<AxisCurrPosData>> {
    return this.telemetry.axisGetCurrPosInst(axisIdx);
  }

  async groupGetCurrPosInst(groupIdx: number): Promise<ApiResponse<GroupCurrPosData>> {
    return this.telemetry.groupGetCurrPosInst(groupIdx);
  }

  async axisGetAlarmsInst(axisIdx: number): Promise<ApiResponse<AxisAlarmsData>> {
    return this.telemetry.axisGetAlarmsInst(axisIdx);
  }

  async groupGetAlarmsInst(groupIdx: number): Promise<ApiResponse<GroupAlarmsData>> {
    return this.telemetry.groupGetAlarmsInst(groupIdx);
  }

  async getStatusInst(): Promise<ApiResponse<StatusData>> {
    return this.telemetry.getStatusInst();
  }
}

// Global server instance tracking
let serverInstance: ServerApi | null = null;

const DEFAULT_CONFIG = {
  baseUrl: '/api',
  timeout: 5000,
};

/**
 * Initialize the server with custom configuration
 * This should be called once at application startup
 */
export function initServer(config = DEFAULT_CONFIG): ServerApi {
  logger.info('Initializing server with config:', config);
  serverInstance = new ServerApi(config);
  return serverInstance;
}

/**
 * Original getServer function
 */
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
export function getServerInstance(): ServerApi {
  return getServer();
}

export { getServer };
