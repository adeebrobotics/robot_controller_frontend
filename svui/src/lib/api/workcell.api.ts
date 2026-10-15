import type {
  ApiResponse,
  ConvSpdData,
  ConvCamData,
  ContCamData,
  GroupConvCamData,
  GroupContCamData,
  GroupConvPickupData,
  GroupConvDropoffData,
  GroupConvData,
  GroupContDropoffData,
  GroupContPickupData,
  GroupContData,
  GroupContPickupIdxData,
  ContData,
  ContPartData,
  ContBoolData,
  ContPartBoolData,
} from './types';
import type { RobotApi } from './client';
import { CALIB_REQ_OPTS } from './payloads';

/**
 * Workcell API
 * Handles conveyors, containers, cameras/vision calibration, and coordinated tracking/intercepts.
 */
export class WorkcellApi {
  constructor(protected http: RobotApi) {}

  // ================================
  // Conveyor Operations
  // ================================

  async convSetSpd(convIdx: number, speed: number): Promise<ApiResponse<ConvSpdData>> {
    return this.http.reqAndWait<ConvSpdData>('conv_set_spd', {
      cnv_idx: convIdx,
      cnv_spd: speed,
    });
  }

  async convGetSpd(convIdx: number): Promise<ApiResponse<ConvSpdData>> {
    return this.http.reqAndWait<ConvSpdData>('conv_get_spd', {
      cnv_idx: convIdx,
    });
  }

  async convCalibratePos(convIdx: number, camIdx: number): Promise<ApiResponse<ConvCamData>> {
    return this.http.reqAndWait<ConvCamData>(
      'conv_calibrate_pos',
      { cnv_idx: convIdx, cam_idx: camIdx },
      CALIB_REQ_OPTS
    );
  }

  async contCalibratePos(contIdx: number, camIdx: number): Promise<ApiResponse<ContCamData>> {
    return this.http.reqAndWait<ContCamData>(
      'cont_calibrate_pos',
      { cnt_idx: contIdx, cam_idx: camIdx },
      CALIB_REQ_OPTS
    );
  }

  async convCamCalibratePos(
    grpIdx: number = 0,
    convIdx: number = 0,
    camIdx: number = 0
  ): Promise<ApiResponse<GroupConvCamData>> {
    return this.http.reqAndWait<GroupConvCamData>(
      'conv_cam_calibrate_pos',
      {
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
  ): Promise<ApiResponse<GroupContCamData>> {
    return this.http.reqAndWait<GroupContCamData>(
      'cont_cam_calibrate_pos',
      {
        grp_idx: grpIdx,
        cnt_idx: contIdx,
        cam_idx: camIdx,
      },
      CALIB_REQ_OPTS
    );
  }

  async groupConvInterceptPickup(
    groupIdx: number,
    convIdx: number,
    prtIdx: number,
    label: string,
    dropRz: number = 0
  ): Promise<ApiResponse<GroupConvPickupData>> {
    return this.http.reqAndWait<GroupConvPickupData>('group_conv_intercept_pickup', {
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
    prtIdx: number,
    dropRz: number = 0
  ): Promise<ApiResponse<GroupConvDropoffData>> {
    return this.http.reqAndWait<GroupConvDropoffData>('group_conv_intercept_dropoff', {
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx,
      drop_rz: dropRz,
    });
  }

  async groupConvDescend(
    groupIdx: number,
    convIdx: number
  ): Promise<ApiResponse<GroupConvData>> {
    return this.http.reqAndWait<GroupConvData>('group_conv_descend', {
      grp_idx: groupIdx,
      cnv_idx: convIdx,
    });
  }

  async groupConvTrackPickup(
    groupIdx: number,
    convIdx: number
  ): Promise<ApiResponse<GroupConvData>> {
    return this.http.reqAndWait<GroupConvData>('group_conv_track_pickup', {
      grp_idx: groupIdx,
      cnv_idx: convIdx,
    });
  }

  async groupConvTrackDropoff(
    groupIdx: number,
    convIdx: number
  ): Promise<ApiResponse<GroupConvData>> {
    return this.http.reqAndWait<GroupConvData>('group_conv_track_dropoff', {
      grp_idx: groupIdx,
      cnv_idx: convIdx,
    });
  }

  async groupConvAscend(
    groupIdx: number,
    convIdx: number
  ): Promise<ApiResponse<GroupConvData>> {
    return this.http.reqAndWait<GroupConvData>('group_conv_ascend', {
      grp_idx: groupIdx,
      cnv_idx: convIdx,
    });
  }

  async groupConvPickup(
    groupIdx: number,
    convIdx: number,
    prtIdx: number,
    label: string,
    dropRz: number = 0
  ): Promise<ApiResponse<GroupConvPickupData>> {
    return this.http.reqAndWait<GroupConvPickupData>('group_conv_pickup', {
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx,
      label,
      drop_rz: dropRz,
    });
  }

  async groupConvDropoff(
    groupIdx: number,
    convIdx: number,
    prtIdx: number,
    dropRz: number = 0
  ): Promise<ApiResponse<GroupConvDropoffData>> {
    return this.http.reqAndWait<GroupConvDropoffData>('group_conv_dropoff', {
      grp_idx: groupIdx,
      cnv_idx: convIdx,
      prt_idx: prtIdx,
      drop_rz: dropRz,
    });
  }

  // ================================
  // Container Operations
  // ================================

  async groupContInterceptDropoff(
    groupIdx: number,
    cntIdx: number,
    prtIdx: number,
    dropRz: number = 0
  ): Promise<ApiResponse<GroupContDropoffData>> {
    return this.http.reqAndWait<GroupContDropoffData>('group_cont_intercept_dropoff', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx,
      drop_rz: dropRz,
    });
  }

  async groupContInterceptPickup(
    groupIdx: number,
    cntIdx: number,
    prtIdx: number,
    dropRz: number = 0
  ): Promise<ApiResponse<GroupContPickupData>> {
    return this.http.reqAndWait<GroupContPickupData>('group_cont_intercept_pickup', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx,
      drop_rz: dropRz,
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
    prtIdx: number,
    dropRz: number = 0
  ): Promise<ApiResponse<GroupContDropoffData>> {
    return this.http.reqAndWait<GroupContDropoffData>('group_cont_dropoff', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx,
      drop_rz: dropRz,
    });
  }

  async groupContPickup(
    groupIdx: number,
    cntIdx: number,
    prtIdx: number,
    dropRz: number = 0
  ): Promise<ApiResponse<GroupContPickupData>> {
    return this.http.reqAndWait<GroupContPickupData>('group_cont_pickup', {
      grp_idx: groupIdx,
      cnt_idx: cntIdx,
      prt_idx: prtIdx,
      drop_rz: dropRz,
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
