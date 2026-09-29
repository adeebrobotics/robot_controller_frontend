import type {
  ApiResponse,
  BaseResponse,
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
  ApiError,
} from './types';
import type { RobotApi } from './robot-api-client';
import {
  DEFAULT_PAYLOADS,
  REQ_OP_REQ_OPTS,
  COE_VALUE_REQ_OPTS,
  COE_META_REQ_OPTS,
} from './payloads';

/**
 * System API
 * Handles controller lifecycle, fieldbus (EtherCAT) initialization, state transitions,
 * slave management, diagnostics, and CANopen over EtherCAT (CoE) SDO operations.
 */
export class SystemApi {
  // Cache for instant CoE object info queries
  private coeCache = new Map<string, { data: any; timestamp: number }>();
  private readonly CACHE_EXPIRY_MS = 10000;

  constructor(protected http: RobotApi) {}

  private async getCachedInstantQuery<T extends BaseResponse>(
    cacheKey: string,
    endpoint: string
  ): Promise<ApiResponse<T>> {
    const now = Date.now();
    try {
      const response = await this.http.get<T>(endpoint);
      if (response.success && response.data) {
        this.coeCache.set(cacheKey, { data: response.data, timestamp: now });
        return {
          success: true,
          data: { ...response.data, timestamp: now, isStale: false } as T,
        };
      }
      return this.getCachedData<T>(cacheKey, now);
    } catch {
      return this.getCachedData<T>(cacheKey, now);
    }
  }

  private getCachedData<T extends BaseResponse>(cacheKey: string, now: number): ApiResponse<T> {
    const cached = this.coeCache.get(cacheKey);
    if (cached && now - cached.timestamp < this.CACHE_EXPIRY_MS) {
      return {
        success: true,
        data: { ...cached.data, timestamp: cached.timestamp, isStale: true } as T,
      };
    }
    return {
      success: false,
      data: undefined,
      error: {
        message: 'Backend busy and no recent cache available',
        code: '503',
      } as ApiError,
    };
  }

  // ================================
  // System Information & Lifecycle
  // ================================

  async getApiInfo(): Promise<ApiResponse<ApiInfo>> {
    return this.http.get<ApiInfo>('');
  }

  async getSoftwareVersion(): Promise<ApiResponse<SwVersionResponse>> {
    const response = await this.http.get<string | SwVersionResponse>('get_sw_release_version');
    if (response.success && response.data !== undefined) {
      const ver = typeof response.data === 'string' ? response.data : (response.data.version || String(response.data));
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

  async resetController(): Promise<ApiResponse<CmdRspRslt>> {
    return this.http.post<CmdRspRslt>('reset');
  }

  // ================================
  // Network and Initialization
  // ================================

  async initNetwork(): Promise<ApiResponse<CmdRspRslt>> {
    return this.http.reqAndWait('init_network', DEFAULT_PAYLOADS.ecat);
  }

  /**
   * Alias for initNetwork matching v1.0 Step 3.1 specification
   */
  async initEthercatNetwork(): Promise<ApiResponse<CmdRspRslt>> {
    return this.initNetwork();
  }

  async initAxes(): Promise<ApiResponse<CmdRspRslt>> {
    return this.http.reqAndWait('init_axes', DEFAULT_PAYLOADS.motion);
  }

  async requestPreOp(): Promise<ApiResponse<CmdRspRslt>> {
    return this.http.reqAndWait('req_preop', DEFAULT_PAYLOADS.ecat);
  }

  async requestOp(): Promise<ApiResponse<CmdRspRslt>> {
    return this.http.reqAndWait('req_op', DEFAULT_PAYLOADS.ecat, REQ_OP_REQ_OPTS);
  }

  /**
   * Helper method to request operational mode transition
   */
  async requestOpMode(mode: 'preop' | 'op'): Promise<ApiResponse<CmdRspRslt>> {
    return mode === 'op' ? this.requestOp() : this.requestPreOp();
  }

  async getInterfaces(): Promise<ApiResponse<InterfacesData>> {
    return this.http.reqAndWait('get_interfaces', DEFAULT_PAYLOADS.network);
  }

  // ================================
  // Slave Management
  // ================================

  async getNumberOfSlaves(): Promise<ApiResponse<SlaveCountResponse>> {
    const response = await this.http.reqAndWait(
      'get_number_of_slaves',
      DEFAULT_PAYLOADS.slaves
    );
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
    return this.http.reqAndWait(
      'coe_wr_u8',
      { ...DEFAULT_PAYLOADS.coe, slv_idx: slvIdx, index, sub_index: subIndex, val },
      COE_VALUE_REQ_OPTS
    );
  }

  async coeReadU8(
    slvIdx: number,
    index: number,
    subIndex: number
  ): Promise<ApiResponse<CoeU8Data>> {
    return this.http.reqAndWait(
      'coe_rd_u8',
      { ...DEFAULT_PAYLOADS.coe, slv_idx: slvIdx, index, sub_index: subIndex, val: 0 },
      COE_VALUE_REQ_OPTS
    );
  }

  async coeWriteU16(
    slvIdx: number,
    index: number,
    subIndex: number,
    val: number
  ): Promise<ApiResponse<CoeU16Data>> {
    return this.http.reqAndWait(
      'coe_wr_u16',
      { ...DEFAULT_PAYLOADS.coe, slv_idx: slvIdx, index, sub_index: subIndex, val },
      COE_VALUE_REQ_OPTS
    );
  }

  async coeReadU16(
    slvIdx: number,
    index: number,
    subIndex: number
  ): Promise<ApiResponse<CoeU16Data>> {
    return this.http.reqAndWait(
      'coe_rd_u16',
      { ...DEFAULT_PAYLOADS.coe, slv_idx: slvIdx, index, sub_index: subIndex, val: 0 },
      COE_VALUE_REQ_OPTS
    );
  }

  async coeWriteU32(
    slvIdx: number,
    index: number,
    subIndex: number,
    val: number
  ): Promise<ApiResponse<CoeU32Data>> {
    return this.http.reqAndWait(
      'coe_wr_u32',
      { ...DEFAULT_PAYLOADS.coe, slv_idx: slvIdx, index, sub_index: subIndex, val },
      COE_VALUE_REQ_OPTS
    );
  }

  async coeReadU32(
    slvIdx: number,
    index: number,
    subIndex: number
  ): Promise<ApiResponse<CoeU32Data>> {
    return this.http.reqAndWait(
      'coe_rd_u32',
      { ...DEFAULT_PAYLOADS.coe, slv_idx: slvIdx, index, sub_index: subIndex, val: 0 },
      COE_VALUE_REQ_OPTS
    );
  }

  /**
   * Unified CoE Read helper
   */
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

  /**
   * Unified CoE Write helper
   */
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
    return this.http.reqAndWait('set_cia402_op_mode', {
      ...DEFAULT_PAYLOADS.coe,
      slv_idx: slvIdx,
      op_mode: opMode,
    });
  }

  // ================================
  // EtherCAT / CoE Metadata (Table Build)
  // ================================

  async getNumberOfCoeObjects(slvIdx: number): Promise<ApiResponse<CoeNumObjectsData>> {
    return this.http.reqAndWait(
      'get_number_of_coe_objects',
      {
        ...DEFAULT_PAYLOADS.base,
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
    return this.http.reqAndWait(
      'get_coe_object_info',
      {
        ...DEFAULT_PAYLOADS.base,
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
    return this.getCachedInstantQuery<CoeObjInfoData>(cacheKey, endpoint);
  }
}

