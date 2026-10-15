import { describe, expect, it, vi } from 'vitest';
import { ServerApi } from './server';
import type { RobotApi } from './client';
import type { ApiResponse } from './types';

describe('Domain Method to Backend Route Contract Test', () => {
  const successResponse: ApiResponse<any> = {
    success: true,
    data: { done: true, rslt: 0 },
    status: 200,
  };

  const createMockRobotApi = () => {
    return {
      config: { baseUrl: '/api', timeout: 5000 },
      request: vi.fn().mockResolvedValue(successResponse),
      get: vi.fn().mockResolvedValue(successResponse),
      post: vi.fn().mockResolvedValue(successResponse),
      reqAndWait: vi.fn().mockResolvedValue(successResponse),
    } as unknown as RobotApi;
  };

  describe('All 81 Documented Command Routes', () => {
    // 1. Axis Motion (9)
    const axisMotionCases: Array<{
      endpoint: string;
      call: (server: ServerApi) => Promise<any>;
      expectedPayload: Record<string, any>;
    }> = [
      {
        endpoint: 'axis_move_pos',
        call: (s) => s.motion.axisMovePos(2, 100),
        expectedPayload: { axs_idx: 2, end_pos: 100 },
      },
      {
        endpoint: 'axis_move_vel',
        call: (s) => s.motion.axisMoveVel(2, 50),
        expectedPayload: { axs_idx: 2, end_vel: 50 },
      },
      {
        endpoint: 'axis_move_rel',
        call: (s) => s.motion.axisMoveRel(2, -10),
        expectedPayload: { axs_idx: 2, rel_pos: -10 },
      },
      {
        endpoint: 'axis_motion_done',
        call: (s) => s.motion.axisMotionDone(2),
        expectedPayload: { axs_idx: 2, val: false },
      },
      {
        endpoint: 'axis_quick_stop',
        call: (s) => s.motion.axisQuickStop(2),
        expectedPayload: { axs_idx: 2 },
      },
      {
        endpoint: 'axis_move_home',
        call: (s) => s.motion.axisMoveHome(2),
        expectedPayload: { axs_idx: 2 },
      },
      {
        endpoint: 'axis_sleep',
        call: (s) => s.motion.axisSleep(2, 500),
        expectedPayload: { axs_idx: 2, t_tot: 500 },
      },
      {
        endpoint: 'axis_set_spd_prcn',
        call: (s) => s.motion.axisSetSpdPrcn(2, 80),
        expectedPayload: { axs_idx: 2, prcn: 80 },
      },
      {
        endpoint: 'axis_get_spd_prcn',
        call: (s) => s.motion.axisGetSpdPrcn(2),
        expectedPayload: { axs_idx: 2 },
      },
    ];

    // 2. Group Motion (9)
    const groupMotionCases: Array<{
      endpoint: string;
      call: (server: ServerApi) => Promise<any>;
      expectedPayload: Record<string, any>;
    }> = [
      {
        endpoint: 'group_move_pos',
        call: (s) => s.motion.groupMovePos(0, [10, 20], 'World'),
        expectedPayload: { grp_idx: 0, end_pos: [10, 20], coord_type: 'World' },
      },
      {
        endpoint: 'group_move_rel',
        call: (s) => s.motion.groupMoveRel(0, [5, -5], 'World'),
        expectedPayload: { grp_idx: 0, rel_pos: [5, -5], coord_type: 'World' },
      },
      {
        endpoint: 'group_motion_done',
        call: (s) => s.motion.groupMotionDone(0),
        expectedPayload: { grp_idx: 0, val: false },
      },
      {
        endpoint: 'group_get_bgn_pos',
        call: (s) => s.motion.groupGetBgnPos(0, 'World'),
        expectedPayload: { grp_idx: 0, coord_type: 'World', bgn_pos: [] },
      },
      {
        endpoint: 'group_quick_stop',
        call: (s) => s.motion.groupQuickStop(0),
        expectedPayload: { grp_idx: 0 },
      },
      {
        endpoint: 'group_move_home',
        call: (s) => s.motion.groupMoveHome(0),
        expectedPayload: { grp_idx: 0 },
      },
      {
        endpoint: 'group_sleep',
        call: (s) => s.motion.groupSleep(0, 1000),
        expectedPayload: { grp_idx: 0, t_tot: 1000 },
      },
      {
        endpoint: 'group_set_spd_prcn',
        call: (s) => s.motion.groupSetSpdPrcn(0, 75),
        expectedPayload: { grp_idx: 0, prcn: 75 },
      },
      {
        endpoint: 'group_get_spd_prcn',
        call: (s) => s.motion.groupGetSpdPrcn(0),
        expectedPayload: { grp_idx: 0 },
      },
    ];

    // 3. Control & Safety (18)
    const controlCases: Array<{
      endpoint: string;
      call: (server: ServerApi) => Promise<any>;
      expectedPayload: Record<string, any>;
    }> = [
      {
        endpoint: 'axis_servo_on',
        call: (s) => s.control.axisServoOn(1),
        expectedPayload: { axs_idx: 1 },
      },
      {
        endpoint: 'axis_servo_off',
        call: (s) => s.control.axisServoOff(1),
        expectedPayload: { axs_idx: 1 },
      },
      {
        endpoint: 'group_servo_on',
        call: (s) => s.control.groupServoOn(0),
        expectedPayload: { grp_idx: 0 },
      },
      {
        endpoint: 'group_servo_off',
        call: (s) => s.control.groupServoOff(0),
        expectedPayload: { grp_idx: 0 },
      },
      {
        endpoint: 'axis_clear_alarms',
        call: (s) => s.control.axisClearAlarms(1),
        expectedPayload: { axs_idx: 1 },
      },
      {
        endpoint: 'axis_get_alarms',
        call: (s) => s.control.axisGetAlarms(1),
        expectedPayload: { axs_idx: 1 },
      },
      {
        endpoint: 'group_clear_alarms',
        call: (s) => s.control.groupClearAlarms(0),
        expectedPayload: { grp_idx: 0 },
      },
      {
        endpoint: 'group_get_alarms',
        call: (s) => s.control.groupGetAlarms(0),
        expectedPayload: { grp_idx: 0 },
      },
      {
        endpoint: 'clear_alarms',
        call: (s) => s.control.clearAlarms(),
        expectedPayload: {},
      },
      {
        endpoint: 'axis_zero',
        call: (s) => s.control.axisZero(1),
        expectedPayload: { axs_idx: 1 },
      },
      {
        endpoint: 'group_zero',
        call: (s) => s.control.groupZero(0),
        expectedPayload: { grp_idx: 0 },
      },
      {
        endpoint: 'axis_write_dig_out',
        call: (s) => s.control.axisWriteDigOut(1, 3, true),
        expectedPayload: { axs_idx: 1, bit_off: 3, val: true },
      },
      {
        endpoint: 'axis_read_dig_in',
        call: (s) => s.control.axisReadDigIn(1, 3),
        expectedPayload: { axs_idx: 1, bit_off: 3, val: false },
      },
      {
        endpoint: 'group_write_dig_out',
        call: (s) => s.control.groupWriteDigOut(0, 1, 3, true),
        expectedPayload: { grp_idx: 0, axs_idx: 1, bit_off: 3, val: true },
      },
      {
        endpoint: 'group_end_eff_engage',
        call: (s) => s.control.groupEndEffEngage(0),
        expectedPayload: { grp_idx: 0 },
      },
      {
        endpoint: 'group_end_eff_eject',
        call: (s) => s.control.groupEndEffEject(0),
        expectedPayload: { grp_idx: 0 },
      },
      {
        endpoint: 'group_end_eff_clear',
        call: (s) => s.control.groupEndEffClear(0),
        expectedPayload: { grp_idx: 0 },
      },
      {
        endpoint: 'emergency_stop',
        call: (s) => s.motion.emergencyStop(),
        expectedPayload: {},
      },
    ];

    // 4. Network and EtherCAT (15)
    const networkCases: Array<{
      endpoint: string;
      call: (server: ServerApi) => Promise<any>;
      expectedPayload: Record<string, any>;
    }> = [
      {
        endpoint: 'init_network',
        call: (s) => s.system.initNetwork(),
        expectedPayload: {},
      },
      {
        endpoint: 'init_axes',
        call: (s) => s.system.initAxes(),
        expectedPayload: {},
      },
      {
        endpoint: 'req_preop',
        call: (s) => s.system.requestPreOp(),
        expectedPayload: {},
      },
      {
        endpoint: 'req_op',
        call: (s) => s.system.requestOp(),
        expectedPayload: {},
      },
      {
        endpoint: 'get_interfaces',
        call: (s) => s.system.getInterfaces(),
        expectedPayload: { interfaces: [] },
      },
      {
        endpoint: 'get_number_of_slaves',
        call: (s) => s.system.getNumberOfSlaves(),
        expectedPayload: { num_slaves: 0 },
      },
      {
        endpoint: 'coe_wr_u8',
        call: (s) => s.system.coeWriteU8(1, 0x6040, 0, 6),
        expectedPayload: { slv_idx: 1, index: 0x6040, sub_index: 0, val: 6 },
      },
      {
        endpoint: 'coe_rd_u8',
        call: (s) => s.system.coeReadU8(1, 0x6040, 0),
        expectedPayload: { slv_idx: 1, index: 0x6040, sub_index: 0, val: 0 },
      },
      {
        endpoint: 'coe_wr_u16',
        call: (s) => s.system.coeWriteU16(1, 0x6040, 0, 6),
        expectedPayload: { slv_idx: 1, index: 0x6040, sub_index: 0, val: 6 },
      },
      {
        endpoint: 'coe_rd_u16',
        call: (s) => s.system.coeReadU16(1, 0x6040, 0),
        expectedPayload: { slv_idx: 1, index: 0x6040, sub_index: 0, val: 0 },
      },
      {
        endpoint: 'coe_wr_u32',
        call: (s) => s.system.coeWriteU32(1, 0x6040, 0, 6),
        expectedPayload: { slv_idx: 1, index: 0x6040, sub_index: 0, val: 6 },
      },
      {
        endpoint: 'coe_rd_u32',
        call: (s) => s.system.coeReadU32(1, 0x6040, 0),
        expectedPayload: { slv_idx: 1, index: 0x6040, sub_index: 0, val: 0 },
      },
      {
        endpoint: 'set_cia402_op_mode',
        call: (s) => s.system.setCia402OpMode(1, 8),
        expectedPayload: { slv_idx: 1, op_mode: 8 },
      },
      {
        endpoint: 'get_number_of_coe_objects',
        call: (s) => s.system.getNumberOfCoeObjects(1),
        expectedPayload: { slv_idx: 1, num_objects: 0xffff },
      },
      {
        endpoint: 'get_coe_object_info',
        call: (s) => s.system.getCoeObjectInfo(1, 0x1000, 0),
        expectedPayload: { slv_idx: 1, obj_idx: 0x1000, sub_index: 0 },
      },
    ];

    // 5. Position Commands (2)
    const positionCases: Array<{
      endpoint: string;
      call: (server: ServerApi) => Promise<any>;
      expectedPayload: Record<string, any>;
    }> = [
      {
        endpoint: 'axis_get_curr_pos',
        call: (s) => s.telemetry.getAxisCurrentPosition(1),
        expectedPayload: { axs_idx: 1, curr_pos: 0 },
      },
      {
        endpoint: 'group_get_curr_pos',
        call: (s) => s.telemetry.getGroupCurrentPosition(0),
        expectedPayload: { grp_idx: 0, joint_pos: [], world_pos: [] },
      },
    ];

    // 6. Conveyor, Container, and Workcell (28)
    const workcellCases: Array<{
      endpoint: string;
      call: (server: ServerApi) => Promise<any>;
      expectedPayload: Record<string, any>;
    }> = [
      {
        endpoint: 'conv_set_spd',
        call: (s) => s.workcell.convSetSpd(0, 100),
        expectedPayload: { cnv_idx: 0, cnv_spd: 100 },
      },
      {
        endpoint: 'conv_get_spd',
        call: (s) => s.workcell.convGetSpd(0),
        expectedPayload: { cnv_idx: 0 },
      },
      {
        endpoint: 'conv_calibrate_pos',
        call: (s) => s.workcell.convCalibratePos(0, 1),
        expectedPayload: { cnv_idx: 0, cam_idx: 1 },
      },
      {
        endpoint: 'cont_calibrate_pos',
        call: (s) => s.workcell.contCalibratePos(0, 1),
        expectedPayload: { cnt_idx: 0, cam_idx: 1 },
      },
      {
        endpoint: 'conv_cam_calibrate_pos',
        call: (s) => s.workcell.convCamCalibratePos(0, 0, 1),
        expectedPayload: { grp_idx: 0, cnv_idx: 0, cam_idx: 1 },
      },
      {
        endpoint: 'cont_cam_calibrate_pos',
        call: (s) => s.workcell.contCamCalibratePos(0, 0, 1),
        expectedPayload: { grp_idx: 0, cnt_idx: 0, cam_idx: 1 },
      },
      {
        endpoint: 'group_conv_intercept_pickup',
        call: (s) => s.workcell.groupConvInterceptPickup(0, 0, 1, 'pkg', 45),
        expectedPayload: { grp_idx: 0, cnv_idx: 0, prt_idx: 1, label: 'pkg', drop_rz: 45 },
      },
      {
        endpoint: 'group_conv_intercept_dropoff',
        call: (s) => s.workcell.groupConvInterceptDropoff(0, 0, 1, 45),
        expectedPayload: { grp_idx: 0, cnv_idx: 0, prt_idx: 1, drop_rz: 45 },
      },
      {
        endpoint: 'group_conv_descend',
        call: (s) => s.workcell.groupConvDescend(0, 0),
        expectedPayload: { grp_idx: 0, cnv_idx: 0 },
      },
      {
        endpoint: 'group_conv_track_pickup',
        call: (s) => s.workcell.groupConvTrackPickup(0, 0),
        expectedPayload: { grp_idx: 0, cnv_idx: 0 },
      },
      {
        endpoint: 'group_conv_track_dropoff',
        call: (s) => s.workcell.groupConvTrackDropoff(0, 0),
        expectedPayload: { grp_idx: 0, cnv_idx: 0 },
      },
      {
        endpoint: 'group_conv_ascend',
        call: (s) => s.workcell.groupConvAscend(0, 0),
        expectedPayload: { grp_idx: 0, cnv_idx: 0 },
      },
      {
        endpoint: 'group_conv_pickup',
        call: (s) => s.workcell.groupConvPickup(0, 0, 1, 'pkg', 45),
        expectedPayload: { grp_idx: 0, cnv_idx: 0, prt_idx: 1, label: 'pkg', drop_rz: 45 },
      },
      {
        endpoint: 'group_conv_dropoff',
        call: (s) => s.workcell.groupConvDropoff(0, 0, 1, 45),
        expectedPayload: { grp_idx: 0, cnv_idx: 0, prt_idx: 1, drop_rz: 45 },
      },
      {
        endpoint: 'group_cont_intercept_dropoff',
        call: (s) => s.workcell.groupContInterceptDropoff(0, 0, 1, 45),
        expectedPayload: { grp_idx: 0, cnt_idx: 0, prt_idx: 1, drop_rz: 45 },
      },
      {
        endpoint: 'group_cont_intercept_pickup',
        call: (s) => s.workcell.groupContInterceptPickup(0, 0, 1, 45),
        expectedPayload: { grp_idx: 0, cnt_idx: 0, prt_idx: 1, drop_rz: 45 },
      },
      {
        endpoint: 'group_cont_descend',
        call: (s) => s.workcell.groupContDescend(0, 0),
        expectedPayload: { grp_idx: 0, cnt_idx: 0 },
      },
      {
        endpoint: 'group_cont_track_dropoff',
        call: (s) => s.workcell.groupContTrackDropoff(0, 0),
        expectedPayload: { grp_idx: 0, cnt_idx: 0 },
      },
      {
        endpoint: 'group_cont_track_pickup',
        call: (s) => s.workcell.groupContTrackPickup(0, 0),
        expectedPayload: { grp_idx: 0, cnt_idx: 0 },
      },
      {
        endpoint: 'group_cont_ascend',
        call: (s) => s.workcell.groupContAscend(0, 0),
        expectedPayload: { grp_idx: 0, cnt_idx: 0 },
      },
      {
        endpoint: 'group_cont_dropoff',
        call: (s) => s.workcell.groupContDropoff(0, 0, 1, 45),
        expectedPayload: { grp_idx: 0, cnt_idx: 0, prt_idx: 1, drop_rz: 45 },
      },
      {
        endpoint: 'group_cont_pickup',
        call: (s) => s.workcell.groupContPickup(0, 0, 1, 45),
        expectedPayload: { grp_idx: 0, cnt_idx: 0, prt_idx: 1, drop_rz: 45 },
      },
      {
        endpoint: 'cont_set_empty',
        call: (s) => s.workcell.contSetEmpty(0),
        expectedPayload: { cnt_idx: 0 },
      },
      {
        endpoint: 'cont_set_full',
        call: (s) => s.workcell.contSetFull(0, 1),
        expectedPayload: { cnt_idx: 0, prt_idx: 1 },
      },
      {
        endpoint: 'group_cont_intercept_pickup_idx',
        call: (s) => s.workcell.groupContInterceptPickupIdx(0, 0, 1, 45, 1, 2, 3),
        expectedPayload: {
          grp_idx: 0,
          cnt_idx: 0,
          prt_idx: 1,
          drop_rz: 45,
          i_idx: 1,
          j_idx: 2,
          k_idx: 3,
        },
      },
      {
        endpoint: 'group_cont_pickup_idx',
        call: (s) => s.workcell.groupContPickupIdx(0, 0, 1, 45, 1, 2, 3),
        expectedPayload: {
          grp_idx: 0,
          cnt_idx: 0,
          prt_idx: 1,
          drop_rz: 45,
          i_idx: 1,
          j_idx: 2,
          k_idx: 3,
        },
      },
      {
        endpoint: 'cont_not_empty',
        call: (s) => s.workcell.contNotEmpty(0),
        expectedPayload: { cnt_idx: 0, val: false },
      },
      {
        endpoint: 'cont_not_full',
        call: (s) => s.workcell.contNotFull(0, 1),
        expectedPayload: { cnt_idx: 0, prt_idx: 1, val: false },
      },
    ];

    const allCommandCases = [
      ...axisMotionCases,
      ...groupMotionCases,
      ...controlCases,
      ...networkCases,
      ...positionCases,
      ...workcellCases,
    ];

    it('contains exactly 81 documented command test cases', () => {
      expect(allCommandCases.length).toBe(81);
    });

    allCommandCases.forEach(({ endpoint, call, expectedPayload }) => {
      it(`dispatches reqAndWait('${endpoint}') with exact wire payload`, async () => {
        const mockController = createMockRobotApi();
        const server = new ServerApi(mockController);

        await call(server);

        const calls = (mockController.reqAndWait as any).mock.calls;
        expect(calls.length).toBe(1);
        expect(calls[0][0]).toBe(endpoint);
        expect(calls[0][1]).toEqual(expectedPayload);
      });
    });
  });

  describe('Documented Instant GET Routes (6)', () => {
    const instantGetCases = [
      {
        name: 'get_status_inst',
        call: (s: ServerApi) => s.telemetry.getStatusInst(),
        expectedRoute: 'get_status_inst',
      },
      {
        name: 'axis_get_curr_pos_inst/2',
        call: (s: ServerApi) => s.telemetry.axisGetCurrPosInst(2),
        expectedRoute: 'axis_get_curr_pos_inst/2',
      },
      {
        name: 'group_get_curr_pos_inst/0',
        call: (s: ServerApi) => s.telemetry.groupGetCurrPosInst(0),
        expectedRoute: 'group_get_curr_pos_inst/0',
      },
      {
        name: 'axis_get_alarms_inst/2',
        call: (s: ServerApi) => s.telemetry.axisGetAlarmsInst(2),
        expectedRoute: 'axis_get_alarms_inst/2',
      },
      {
        name: 'group_get_alarms_inst/0',
        call: (s: ServerApi) => s.telemetry.groupGetAlarmsInst(0),
        expectedRoute: 'group_get_alarms_inst/0',
      },
      {
        name: 'get_coe_object_info_inst/1/0x1000/0',
        call: (s: ServerApi) => s.system.getCoeObjectInfoInst(1, 0x1000, 0),
        expectedRoute: 'get_coe_object_info_inst/1/4096/0',
      },
    ];

    instantGetCases.forEach(({ name, call, expectedRoute }) => {
      it(`dispatches GET route '${expectedRoute}' directly without polling`, async () => {
        const mockController = createMockRobotApi();
        const server = new ServerApi(mockController);

        await call(server);

        expect(mockController.get).toHaveBeenCalledWith(expectedRoute);
        expect(mockController.reqAndWait).not.toHaveBeenCalled();
      });
    });
  });

  describe('Direct Controller Routes', () => {
    it('dispatches getApiInfo via GET /', async () => {
      const mockController = createMockRobotApi();
      const server = new ServerApi(mockController);
      await server.system.getApiInfo();
      expect(mockController.get).toHaveBeenCalledWith('');
    });

    it('dispatches getSoftwareVersion via GET get_sw_release_version', async () => {
      const mockController = createMockRobotApi();
      const server = new ServerApi(mockController);
      await server.system.getSoftwareVersion();
      expect(mockController.get).toHaveBeenCalledWith('get_sw_release_version');
    });

    it('dispatches resetController via POST reset', async () => {
      const mockController = createMockRobotApi();
      const server = new ServerApi(mockController);
      await server.system.resetController();
      expect(mockController.post).toHaveBeenCalledWith('reset');
    });

    it('dispatches getConfig via GET get_config', async () => {
      const mockController = createMockRobotApi();
      const server = new ServerApi(mockController);
      await server.config.getConfig();
      expect(mockController.get).toHaveBeenCalledWith('get_config');
    });

    it('dispatches saveConfig via POST save_config without command protocol fields', async () => {
      const mockController = createMockRobotApi();
      const server = new ServerApi(mockController);
      const mockConfig: any = { axes: [], groups: [] };
      await server.config.saveConfig(mockConfig, '');
      expect(mockController.post).toHaveBeenCalledWith('save_config', {
        config: mockConfig,
        file_name: '',
      });
      expect(mockController.reqAndWait).not.toHaveBeenCalled();
    });

    it('dispatches getConfigFiles via GET get_config_files', async () => {
      const mockController = createMockRobotApi();
      const server = new ServerApi(mockController);
      await server.config.getConfigFiles();
      expect(mockController.get).toHaveBeenCalledWith('get_config_files');
    });
  });
});
