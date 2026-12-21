import type {
  ApiResponse,
  CmdRspRslt,
  SwVersionResponse,
  SlaveCountResponse,
  CoeU8Data,
  CoeU16Data,
  CoeU32Data,
  Cia402OpModeData,
  ApiInfo,
  InterfacesData,
  CoeNumObjectsData,
  CoeObjInfoData,
} from './types';
import type { RobotApi } from './client';
import { InstantQueryCache } from './base/cache';
import {
  REQ_OP_REQ_OPTS,
  COE_VALUE_REQ_OPTS,
  COE_READ_REQ_OPTS,
  COE_META_REQ_OPTS,
  getEthercatReadTimeoutMs,
} from './payloads';
import type { CommandOptions } from './commands/types';

export const INIT_AXES_COMMAND_OPTIONS: CommandOptions = {
  // Axis discovery/homing can take substantially longer than ordinary commands.
  maxAttempts: 480,
  waitTime: 250,
  timeout: 10_000,
};

/**
 * System API
 * Handles controller lifecycle, fieldbus (EtherCAT) initialization, state transitions,
 * slave management, diagnostics, and CANopen over EtherCAT (CoE) SDO operations.
 */
export class SystemApi {
  private readonly coeCache = new InstantQueryCache(10000);

  constructor(protected http: RobotApi) {}

  // ================================
  // System Information & Lifecycle
  // ================================

  async getApiInfo(): Promise<ApiResponse<ApiInfo>> {
    return this.http.get<ApiInfo>('');
  }

  async getSoftwareVersion(): Promise<ApiResponse<SwVersionResponse>> {
    const response = await this.http.get<string | SwVersionResponse>('get_sw_release_version');
    if (response.success && response.data !== undefined) {
      const ver =
        typeof response.data === 'string'
          ? response.data
          : response.data.version || String(response.data);
      return {
        success: true,
        data: {
          version: ver,
          rslt: 0,
          done: true,
        },
      };
    }
    return response as ApiResponse<SwVersionResponse>;
  }

  async verifyLicense(): Promise<ApiResponse<boolean>> {
    return this.http.get<boolean>('verify_license');
  }

  async resetController(): Promise<ApiResponse<void>> {
    return this.http.post<void>('reset');
  }

  async emergencyStop(): Promise<ApiResponse<CmdRspRslt>> {
    return this.http.reqAndWait<CmdRspRslt>('emergency_stop', {});
  }

  // ================================
  // Network and Initialization
  // ================================

  async initNetwork(): Promise<ApiResponse<CmdRspRslt>> {
    return this.http.reqAndWait<CmdRspRslt>('init_network', {});
  }

  async initAxes(): Promise<ApiResponse<CmdRspRslt>> {
    return this.http.reqAndWait<CmdRspRslt>('init_axes', {}, INIT_AXES_COMMAND_OPTIONS);
  }

  async requestPreOp(): Promise<ApiResponse<CmdRspRslt>> {
    return this.http.reqAndWait<CmdRspRslt>('req_preop', {});
  }

  async requestOp(): Promise<ApiResponse<CmdRspRslt>> {
    return this.http.reqAndWait<CmdRspRslt>('req_op', {}, REQ_OP_REQ_OPTS);
  }

  async getInterfaces(): Promise<ApiResponse<InterfacesData>> {
    return this.http.reqAndWait<InterfacesData>('get_interfaces', { interfaces: [] });
  }

  // ================================
  // Slave Management
  // ================================

  async getNumberOfSlaves(): Promise<ApiResponse<SlaveCountResponse>> {
    const response = await this.http.reqAndWait<SlaveCountResponse>('get_number_of_slaves', {
      num_slaves: 0,
    });
    if (response.success && response.data) {
      const num_slaves = response.data.num_slaves ?? response.data.num_slvs ?? 0;
      return {
        success: true,
        data: {
          ...response.data,
          num_slaves,
          num_slvs: num_slaves,
        },
      };
    }
    return response;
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
    return this.http.reqAndWait<CoeU8Data>(
      'coe_wr_u8',
      { slv_idx: slvIdx, index, sub_index: subIndex, val },
      COE_VALUE_REQ_OPTS
    );
  }

  async coeReadU8(
    slvIdx: number,
    index: number,
    subIndex: number
  ): Promise<ApiResponse<CoeU8Data>> {
    return this.http.reqAndWait<CoeU8Data>(
      'coe_rd_u8',
      { slv_idx: slvIdx, index, sub_index: subIndex, val: 0 },
      COE_READ_REQ_OPTS
    );
  }

  async coeWriteU16(
    slvIdx: number,
    index: number,
    subIndex: number,
    val: number
  ): Promise<ApiResponse<CoeU16Data>> {
    return this.http.reqAndWait<CoeU16Data>(
      'coe_wr_u16',
      { slv_idx: slvIdx, index, sub_index: subIndex, val },
      COE_VALUE_REQ_OPTS
    );
  }

  async coeReadU16(
    slvIdx: number,
    index: number,
    subIndex: number
  ): Promise<ApiResponse<CoeU16Data>> {
    return this.http.reqAndWait<CoeU16Data>(
      'coe_rd_u16',
      { slv_idx: slvIdx, index, sub_index: subIndex, val: 0 },
      COE_READ_REQ_OPTS
    );
  }

  async coeWriteU32(
    slvIdx: number,
    index: number,
    subIndex: number,
    val: number
  ): Promise<ApiResponse<CoeU32Data>> {
    return this.http.reqAndWait<CoeU32Data>(
      'coe_wr_u32',
      { slv_idx: slvIdx, index, sub_index: subIndex, val },
      COE_VALUE_REQ_OPTS
    );
  }

  async coeReadU32(
    slvIdx: number,
    index: number,
    subIndex: number
  ): Promise<ApiResponse<CoeU32Data>> {
    return this.http.reqAndWait<CoeU32Data>(
      'coe_rd_u32',
      { slv_idx: slvIdx, index, sub_index: subIndex, val: 0 },
      COE_READ_REQ_OPTS
    );
  }

  /** Unified CoE Read helper */
  async coeRead(
    slvIdx: number,
    index: number,
    subIndex: number,
    bitLength: 8 | 16 | 32 = 16
  ): Promise<ApiResponse<CoeU8Data | CoeU16Data | CoeU32Data>> {
    if (bitLength === 8) return this.coeReadU8(slvIdx, index, subIndex);
    if (bitLength === 32) return this.coeReadU32(slvIdx, index, subIndex);
    return this.coeReadU16(slvIdx, index, subIndex);
  }

  /** Unified CoE Write helper */
  async coeWrite(
    slvIdx: number,
    index: number,
    subIndex: number,
    val: number,
    bitLength: 8 | 16 | 32 = 16
  ): Promise<ApiResponse<CoeU8Data | CoeU16Data | CoeU32Data>> {
    if (bitLength === 8) return this.coeWriteU8(slvIdx, index, subIndex, val);
    if (bitLength === 32) return this.coeWriteU32(slvIdx, index, subIndex, val);
    return this.coeWriteU16(slvIdx, index, subIndex, val);
  }

  async setCia402OpMode(slvIdx: number, opMode: number): Promise<ApiResponse<Cia402OpModeData>> {
    return this.http.reqAndWait<Cia402OpModeData>('set_cia402_op_mode', {
      slv_idx: slvIdx,
      op_mode: opMode,
    });
  }

  // ================================
  // EtherCAT / CoE Metadata
  // ================================

  async getNumberOfCoeObjects(slvIdx: number): Promise<ApiResponse<CoeNumObjectsData>> {
    return this.http.reqAndWait<CoeNumObjectsData>(
      'get_number_of_coe_objects',
      {
        slv_idx: slvIdx,
        num_objects: 0xffff,
      },
      COE_META_REQ_OPTS
    );
  }

  async getCoeObjectInfo(
    slvIdx: number,
    objIdx: number,
    subIndex: number
  ): Promise<ApiResponse<CoeObjInfoData>> {
    return this.http.reqAndWait<CoeObjInfoData>(
      'get_coe_object_info',
      {
        slv_idx: slvIdx,
        obj_idx: objIdx,
        sub_index: subIndex,
      },
      COE_META_REQ_OPTS
    );
  }

  async getCoeObjectInfoInst(
    slvIdx: number,
    objIdx: number,
    subIndex: number
  ): Promise<ApiResponse<CoeObjInfoData>> {
    const cacheKey = `coe_object_info_${slvIdx}_${objIdx}_${subIndex}`;
    const endpoint = `get_coe_object_info_inst/${slvIdx}/${objIdx}/${subIndex}`;
    return this.coeCache.execute(cacheKey, () =>
      this.http.get<CoeObjInfoData>(endpoint, { timeout: getEthercatReadTimeoutMs() })
    );
  }
}
