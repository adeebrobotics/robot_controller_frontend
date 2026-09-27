import type {
  ApiResponse,
  ConvSpdData,
  ConvCamData,
  ContCamData,
  GroupConvInterceptData,
  GroupConvData,
  GroupContInterceptData,
  GroupContData,
  GroupContPickupIdxData,
  ContData,
  ContPartData,
  ContBoolData,
  ContPartBoolData,
} from './types';
import type { CommandApi } from './robot-api-client';
import { DEFAULT_PAYLOADS, CALIB_REQ_OPTS } from './payloads';

/**
 * Workcell API
 * Handles conveyors, containers, cameras/vision calibration, and coordinated tracking/intercepts.
 */
export class WorkcellApi {
  constructor(protected http: CommandApi) {}

  // ================================
  // Conveyor Operations
  // ================================

  async convSetSpd(convIdx: number, speed: number): Promise<ApiResponse<ConvSpdData>> {
    return this.http.reqAndWait<ConvSpdData>('conv_set_spd', {
      ...DEFAULT_PAYLOADS.conveyor,
      cnv_idx: convIdx,
      cnv_spd: speed,
    });
  }

  /**
   * Get conveyor speed (Typst §4.4)
   */
  async convGetSpd(convIdx: number): Promise<ApiResponse<ConvSpdData>> {
    return this.http.reqAndWait<ConvSpdData>('conv_get_spd', {
      ...DEFAULT_PAYLOADS.conveyor,
      cnv_idx: convIdx,
    });
  }

  async convCalibratePos(convIdx: number, camIdx: number): Promise<ApiResponse<ConvCamData>> {
    return this.http.reqAndWait<ConvCamData>(
      'conv_calibrate_pos',
      { ...DEFAULT_PAYLOADS.base, cnv_idx: convIdx, cam_idx: camIdx },
      CALIB_REQ_OPTS
    );
  }

  async contCalibratePos(contIdx: number, camIdx: number): Promise<ApiResponse<ContCamData>> {
    return this.http.reqAndWait<ContCamData>(
      'cont_calibrate_pos',
      { ...DEFAULT_PAYLOADS.base, cnt_idx: contIdx, cam_idx: camIdx },
      CALIB_REQ_OPTS
    );
  }

  async convCamCalibratePos(
    grpIdx: number = 0,
    convIdx: number = 0,
    camIdx: number = 0
  ): Promise<ApiResponse<ConvCamData>> {
    return this.http.reqAndWait<ConvCamData>(
      'conv_cam_calibrate_pos',
      {
        ...DEFAULT_PAYLOADS.base,
        grp_idx: grpIdx,
        cnv_idx: convIdx,
        cam_idx: camIdx,
      },
      CALIB_REQ_OPTS
    );
  }

  async contCamCalibratePos(
    grpIdx: number = 0,
    contIdx: number = 0,
    camIdx: number = 0
  ): Promise<ApiResponse<ContCamData>> {
    return this.http.reqAndWait<ContCamData>(
      'cont_cam_calibrate_pos',
      {
        ...DEFAULT_PAYLOADS.base,
        grp_idx: grpIdx,
        cnt_idx: contIdx,
        cam_idx: camIdx,
      },
      CALIB_REQ_OPTS
    );
  }

  async groupConvIntercept(
    groupIdx: number,
    convIdx: number,
    prtIdx: number,
    label: string,
    dropRz: number
  ): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.http.reqAndWait<GroupConvInterceptData>('group_conv_intercept_pickup', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx,
      label,
      drop_rz: dropRz,
    });
  }

  async groupContIntercept(
    groupIdx: number,
    contIdx: number,
    prtIdx: number,
    label: string,
    dropRz: number
  ): Promise<ApiResponse<GroupContInterceptData>> {
    return this.http.reqAndWait<GroupContInterceptData>('group_cont_intercept_pickup', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnt_idx: contIdx,
      prt_idx: prtIdx,
      label,
      drop_rz: dropRz,
    });
  }

  async groupConvDescend(
    groupIdx: number,
    convIdx: number,
    coordType: string
  ): Promise<ApiResponse<GroupConvData>> {
    return this.http.reqAndWait<GroupConvData>('group_conv_descend', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      coord_type: coordType,
    });
  }

  async groupConvTrackPickup(
    groupIdx: number,
    convIdx: number,
    coordType: string
  ): Promise<ApiResponse<GroupConvData>> {
    return this.http.reqAndWait<GroupConvData>('group_conv_track_pickup', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      coord_type: coordType,
    });
  }

  async groupConvTrackDropoff(
    groupIdx: number,
    convIdx: number,
    coordType: string
  ): Promise<ApiResponse<GroupConvData>> {
    return this.http.reqAndWait<GroupConvData>('group_conv_track_dropoff', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      coord_type: coordType,
    });
  }

  async groupConvAscend(
    groupIdx: number,
    convIdx: number,
    coordType: string
  ): Promise<ApiResponse<GroupConvData>> {
    return this.http.reqAndWait<GroupConvData>('group_conv_ascend', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      coord_type: coordType,
    });
  }

  async groupConvPickup(
    groupIdx: number,
    convIdx: number,
    prtIdx: number,
    label: string,
    dropRz: number
  ): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.http.reqAndWait<GroupConvInterceptData>('group_conv_pickup', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx,
      label,
      drop_rz: dropRz,
    });
  }

  async groupConvInterceptPickup(
    groupIdx: number,
    convIdx: number,
    prtIdx: number,
    label: string,
    dropRz: number
  ): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.http.reqAndWait<GroupConvInterceptData>('group_conv_intercept_pickup', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx,
      label,
      drop_rz: dropRz,
    });
  }

  async groupConvInterceptDropoff(
    groupIdx: number,
    convIdx: number,
    prtIdx: number
  ): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.http.reqAndWait<GroupConvInterceptData>('group_conv_intercept_dropoff', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx,
    });
  }

  async groupConvDropoff(
    groupIdx: number,
    convIdx: number,
    prtIdx: number
  ): Promise<ApiResponse<GroupConvInterceptData>> {
    return this.http.reqAndWait<GroupConvInterceptData>('group_conv_dropoff', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx,
    });
  }

  // ================================
  // Container Operations
  // ================================

  async groupContInterceptDropoff(
    groupIdx: number,
    cntIdx: number,
    prtIdx: number
  ): Promise<ApiResponse<GroupContInterceptData>> {
    return this.http.reqAndWait<GroupContInterceptData>('group_cont_intercept_dropoff', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx,
    });
  }

  async groupContInterceptPickup(
    groupIdx: number,
    cntIdx: number,
    prtIdx: number
  ): Promise<ApiResponse<GroupContInterceptData>> {
    return this.http.reqAndWait<GroupContInterceptData>('group_cont_intercept_pickup', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx,
    });
  }

  async groupContDescend(
    groupIdx: number,
    cntIdx: number
  ): Promise<ApiResponse<GroupContData>> {
    return this.http.reqAndWait<GroupContData>('group_cont_descend', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
    });
  }

  async groupContTrackDropoff(
    groupIdx: number,
    cntIdx: number
  ): Promise<ApiResponse<GroupContData>> {
    return this.http.reqAndWait<GroupContData>('group_cont_track_dropoff', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
    });
  }

  async groupContTrackPickup(
    groupIdx: number,
    cntIdx: number
  ): Promise<ApiResponse<GroupContData>> {
    return this.http.reqAndWait<GroupContData>('group_cont_track_pickup', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
    });
  }

  async groupContAscend(
    groupIdx: number,
    cntIdx: number
  ): Promise<ApiResponse<GroupContData>> {
    return this.http.reqAndWait<GroupContData>('group_cont_ascend', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
    });
  }

  async groupContDropoff(
    groupIdx: number,
    cntIdx: number,
    prtIdx: number
  ): Promise<ApiResponse<GroupContInterceptData>> {
    return this.http.reqAndWait<GroupContInterceptData>('group_cont_dropoff', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx,
    });
  }

  async groupContPickup(
    groupIdx: number,
    cntIdx: number,
    prtIdx: number
  ): Promise<ApiResponse<GroupContInterceptData>> {
    return this.http.reqAndWait<GroupContInterceptData>('group_cont_pickup', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx,
    });
  }

  async contSetEmpty(cntIdx: number): Promise<ApiResponse<ContData>> {
    return this.http.reqAndWait<ContData>('cont_set_empty', {
      cnt_idx: cntIdx,
    });
  }

  async contSetFull(cntIdx: number, prtIdx: number): Promise<ApiResponse<ContPartData>> {
    return this.http.reqAndWait<ContPartData>('cont_set_full', {
      cnt_idx: cntIdx,
      prt_idx: prtIdx,
    });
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
    return this.http.reqAndWait<GroupContPickupIdxData>('group_cont_intercept_pickup_idx', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx,
      drop_rz: dropRz,
      i_idx: iIdx,
      j_idx: jIdx,
      k_idx: kIdx,
    });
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
    return this.http.reqAndWait<GroupContPickupIdxData>('group_cont_pickup_idx', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx,
      drop_rz: dropRz,
      i_idx: iIdx,
      j_idx: jIdx,
      k_idx: kIdx,
    });
  }

  async contNotEmpty(cntIdx: number): Promise<ApiResponse<ContBoolData>> {
    return this.http.reqAndWait<ContBoolData>('cont_not_empty', { cnt_idx: cntIdx, val: false });
  }

  async contNotFull(cntIdx: number, prtIdx: number): Promise<ApiResponse<ContPartBoolData>> {
    return this.http.reqAndWait<ContPartBoolData>('cont_not_full', {
      cnt_idx: cntIdx,
      prt_idx: prtIdx,
      val: false,
    });
  }
}
