import type {
  AxisAlarmsData,
  AxisBoolData,
  AxisCurrPosData,
  AxisData,
  AxisDigOutData,
  AxisMovePosData,
  AxisMoveRelData,
  AxisMoveVelData,
  AxisSleepData,
  AxisSpdPrcnData,
  Cia402OpModeData,
  CmdRspRslt,
  CoeNumObjectsData,
  CoeObjInfoData,
  CoeU8Data,
  CoeU16Data,
  CoeU32Data,
  ContBoolData,
  ContCamData,
  ContData,
  ContPartBoolData,
  ContPartData,
  ConvCamData,
  ConvSpdData,
  GroupAlarmsData,
  GroupBgnPosData,
  GroupBoolData,
  GroupContCamData,
  GroupContData,
  GroupContDropoffData,
  GroupContInterceptData,
  GroupContPickupData,
  GroupContPickupIdxData,
  GroupConvCamData,
  GroupConvData,
  GroupConvDropoffData,
  GroupConvInterceptData,
  GroupConvPickupData,
  GroupCurrPosData,
  GroupData,
  GroupDigOutData,
  GroupMovePosData,
  GroupMoveRelData,
  GroupSleepData,
  GroupSpdPrcnData,
  InterfacesData,
  MotnCmdData,
  SlaveCountResponse,
} from '../types';

/** Fields shared by command payloads where the backend protocol accepts them. */
type CommandRequestFields = {
  rslt?: number;
  done?: boolean;
};

type AxisRequest = CommandRequestFields & { axs_idx: number };
type GroupRequest = CommandRequestFields & { grp_idx: number };
type MotionRequest = CommandRequestFields;
type CoeValueRequest = CommandRequestFields & {
  slv_idx: number;
  index: number;
  sub_index: number;
  val: number;
};


/** Each command endpoint owns the payload it accepts and the response it returns. */
export interface CommandEndpoints {
  // Axis motion
  axis_move_pos: { request: AxisRequest & { end_pos: number }; response: AxisMovePosData };
  axis_move_vel: { request: AxisRequest & { end_vel: number }; response: AxisMoveVelData };
  axis_move_rel: { request: AxisRequest & { rel_pos: number }; response: AxisMoveRelData };
  axis_motion_done: { request: AxisRequest & { val: boolean }; response: AxisBoolData };
  axis_quick_stop: { request: AxisRequest; response: AxisData };
  axis_move_home: { request: AxisRequest; response: AxisData };
  axis_sleep: { request: AxisRequest & { t_tot: number }; response: AxisSleepData };
  axis_set_spd_prcn: { request: AxisRequest & { prcn: number }; response: AxisSpdPrcnData };
  axis_get_spd_prcn: { request: AxisRequest; response: AxisSpdPrcnData };

  // Group motion
  group_move_pos: {
    request: GroupRequest & { end_pos: number[]; coord_type: string };
    response: GroupMovePosData;
  };
  group_move_rel: {
    request: GroupRequest & { rel_pos: number[]; coord_type: string };
    response: GroupMoveRelData;
  };
  group_motion_done: { request: GroupRequest & { val: boolean }; response: GroupBoolData };
  group_get_bgn_pos: {
    request: GroupRequest & { coord_type: string; bgn_pos: number[] };
    response: GroupBgnPosData;
  };
  group_quick_stop: { request: GroupRequest; response: GroupData };
  group_move_home: { request: GroupRequest; response: GroupData };
  group_sleep: { request: GroupRequest & { t_tot: number }; response: GroupSleepData };
  group_set_spd_prcn: { request: GroupRequest & { prcn: number }; response: GroupSpdPrcnData };
  group_get_spd_prcn: { request: GroupRequest; response: GroupSpdPrcnData };

  // Control and safety
  axis_servo_on: { request: AxisRequest; response: AxisData };
  axis_servo_off: { request: AxisRequest; response: AxisData };
  group_servo_on: { request: GroupRequest; response: GroupData };
  group_servo_off: { request: GroupRequest; response: GroupData };
  axis_clear_alarms: { request: AxisRequest; response: AxisData };
  axis_get_alarms: { request: AxisRequest; response: AxisAlarmsData };
  group_clear_alarms: { request: GroupRequest; response: GroupData };
  group_get_alarms: { request: GroupRequest; response: GroupAlarmsData };
  clear_alarms: { request: MotionRequest; response: MotnCmdData };
  axis_zero: { request: AxisRequest; response: AxisData };
  group_zero: { request: GroupRequest; response: GroupData };
  axis_write_dig_out: {
    request: AxisRequest & { bit_off: number; val: boolean };
    response: AxisDigOutData;
  };
  axis_read_dig_in: {
    request: AxisRequest & { bit_off: number; val: boolean };
    response: AxisDigOutData;
  };
  group_write_dig_out: {
    request: GroupRequest & { axs_idx: number; bit_off: number; val: boolean };
    response: GroupDigOutData;
  };
  group_end_eff_engage: { request: GroupRequest; response: GroupData };
  group_end_eff_eject: { request: GroupRequest; response: GroupData };
  group_end_eff_clear: { request: GroupRequest; response: GroupData };
  emergency_stop: { request: MotionRequest; response: MotnCmdData };

  // Network, slaves, and EtherCAT CoE
  init_network: { request: MotionRequest; response: CmdRspRslt };
  init_axes: { request: MotionRequest; response: CmdRspRslt };
  req_preop: { request: MotionRequest; response: CmdRspRslt };
  req_op: { request: MotionRequest; response: CmdRspRslt };
  get_interfaces: { request: { interfaces: readonly string[] }; response: InterfacesData };
  get_number_of_slaves: {
    request: CommandRequestFields & { num_slaves: number };
    response: SlaveCountResponse;
  };
  coe_wr_u8: { request: CoeValueRequest; response: CoeU8Data };
  coe_rd_u8: { request: CoeValueRequest; response: CoeU8Data };
  coe_wr_u16: { request: CoeValueRequest; response: CoeU16Data };
  coe_rd_u16: { request: CoeValueRequest; response: CoeU16Data };
  coe_wr_u32: { request: CoeValueRequest; response: CoeU32Data };
  coe_rd_u32: { request: CoeValueRequest; response: CoeU32Data };
  set_cia402_op_mode: {
    request: CommandRequestFields & { slv_idx: number; op_mode: number };
    response: Cia402OpModeData;
  };
  get_number_of_coe_objects: {
    request: CommandRequestFields & { slv_idx: number; num_objects: number };
    response: CoeNumObjectsData;
  };
  get_coe_object_info: {
    request: CommandRequestFields & { slv_idx: number; obj_idx: number; sub_index: number };
    response: CoeObjInfoData;
  };

  // Telemetry commands using the legacy POST-and-poll protocol
  axis_get_curr_pos: {
    request: AxisRequest & { curr_pos: number };
    response: AxisCurrPosData;
  };
  group_get_curr_pos: {
    request: GroupRequest & { joint_pos: number[]; world_pos: number[] };
    response: GroupCurrPosData;
  };

  // Conveyor, vision, and container workcell operations
  conv_set_spd: {
    request: CommandRequestFields & { cnv_idx: number; cnv_spd: number };
    response: ConvSpdData;
  };
  conv_get_spd: {
    request: CommandRequestFields & { cnv_idx: number; cnv_spd?: number };
    response: ConvSpdData;
  };
  conv_calibrate_pos: {
    request: CommandRequestFields & { cnv_idx: number; cam_idx: number };
    response: ConvCamData;
  };
  cont_calibrate_pos: {
    request: CommandRequestFields & { cnt_idx: number; cam_idx: number };
    response: ContCamData;
  };
  conv_cam_calibrate_pos: {
    request: CommandRequestFields & { grp_idx: number; cnv_idx: number; cam_idx: number };
    response: GroupConvCamData;
  };
  cont_cam_calibrate_pos: {
    request: CommandRequestFields & { grp_idx: number; cnt_idx: number; cam_idx: number };
    response: GroupContCamData;
  };
  group_conv_intercept_pickup: {
    request: GroupRequest & {
      cnv_idx: number;
      prt_idx: number;
      label: string;
      drop_rz: number;
    };
    response: GroupConvPickupData;
  };
  group_cont_intercept_pickup: {
    request: GroupRequest & {
      cnt_idx: number;
      prt_idx: number;
      drop_rz: number;
    };
    response: GroupContPickupData;
  };
  group_conv_descend: {
    request: GroupRequest & { cnv_idx: number };
    response: GroupConvData;
  };
  group_conv_track_pickup: {
    request: GroupRequest & { cnv_idx: number };
    response: GroupConvData;
  };
  group_conv_track_dropoff: {
    request: GroupRequest & { cnv_idx: number };
    response: GroupConvData;
  };
  group_conv_ascend: {
    request: GroupRequest & { cnv_idx: number };
    response: GroupConvData;
  };
  group_conv_pickup: {
    request: GroupRequest & {
      cnv_idx: number;
      prt_idx: number;
      label: string;
      drop_rz: number;
    };
    response: GroupConvPickupData;
  };
  group_conv_intercept_dropoff: {
    request: GroupRequest & { cnv_idx: number; prt_idx: number; drop_rz: number };
    response: GroupConvDropoffData;
  };
  group_conv_dropoff: {
    request: GroupRequest & { cnv_idx: number; prt_idx: number; drop_rz: number };
    response: GroupConvDropoffData;
  };
  group_cont_intercept_dropoff: {
    request: GroupRequest & { cnt_idx: number; prt_idx: number; drop_rz: number };
    response: GroupContDropoffData;
  };
  group_cont_descend: {
    request: GroupRequest & { cnt_idx: number };
    response: GroupContData;
  };
  group_cont_track_dropoff: {
    request: GroupRequest & { cnt_idx: number };
    response: GroupContData;
  };
  group_cont_track_pickup: {
    request: GroupRequest & { cnt_idx: number };
    response: GroupContData;
  };
  group_cont_ascend: {
    request: GroupRequest & { cnt_idx: number };
    response: GroupContData;
  };
  group_cont_dropoff: {
    request: GroupRequest & { cnt_idx: number; prt_idx: number; drop_rz: number };
    response: GroupContDropoffData;
  };
  group_cont_pickup: {
    request: GroupRequest & { cnt_idx: number; prt_idx: number; drop_rz: number };
    response: GroupContPickupData;
  };
  cont_set_empty: { request: { cnt_idx: number }; response: ContData };
  cont_set_full: { request: { cnt_idx: number; prt_idx: number }; response: ContPartData };
  group_cont_intercept_pickup_idx: {
    request: GroupRequest & {
      cnt_idx: number;
      prt_idx: number;
      drop_rz: number;
      i_idx: number;
      j_idx: number;
      k_idx: number;
    };
    response: GroupContPickupIdxData;
  };
  group_cont_pickup_idx: {
    request: GroupRequest & {
      cnt_idx: number;
      prt_idx: number;
      drop_rz: number;
      i_idx: number;
      j_idx: number;
      k_idx: number;
    };
    response: GroupContPickupIdxData;
  };
  cont_not_empty: { request: { cnt_idx: number; val: boolean }; response: ContBoolData };
  cont_not_full: {
    request: { cnt_idx: number; prt_idx: number; val: boolean };
    response: ContPartBoolData;
  };
}

export type CommandEndpoint = keyof CommandEndpoints;
export type CommandRequest<K extends CommandEndpoint> = CommandEndpoints[K]['request'];
export type CommandResponse<K extends CommandEndpoint> = CommandEndpoints[K]['response'];
