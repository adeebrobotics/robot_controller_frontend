# Server API Endpoint Index

All `ServerApi` methods, organized by category. Each follows the POST + GET polling pattern (`reqAndWait`).

Source: `src/lib/api/server.ts`

---

## System

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| `getApiInfo()` | `GET /` | — | `ApiInfo` |
| `getSoftwareVersion()` | `GET /sw_version` | — | `SwVersionResponse` |
| `resetController()` | `POST /reset_controller` | `{ rslt, done }` | `CmdRspRslt` |
| `getConfig()` | `GET /config` | — | `Controller` |
| `saveConfig(config, fileName)` | `POST /config` | `ConfigSaveData` | `ConfigSaveData` |
| `getConfigFiles()` | `GET /config_files` | — | `string[]` |

---

## Network

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| `initNetwork()` | `POST /init_network` | `{ rslt, done }` | `CmdRspRslt` |
| `initAxes()` | `POST /init_axes` | `{ rslt, done }` | `CmdRspRslt` |
| `requestPreOp()` | `POST /request_preop` | `{ rslt, done }` | `CmdRspRslt` |
| `requestOp()` | `POST /request_op` | `{ rslt, done }` | `CmdRspRslt` |
| `getInterfaces()` | `GET /interfaces` | — | `InterfacesData` |
| `getNumberOfSlaves()` | `GET /number_of_slaves` | — | `SlaveCountResponse` |

---

## Axis Control

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| `axisServoOn(axs_idx)` | `POST /axis/servo_on` | `{ axs_idx }` | `AxisData` |
| `axisServoOff(axs_idx)` | `POST /axis/servo_off` | `{ axs_idx }` | `AxisData` |
| `axisMovePos(axs_idx, end_pos)` | `POST /axis/move_pos` | `{ axs_idx, end_pos }` | `AxisMovePosData` |
| `axisMoveVel(axs_idx, end_vel)` | `POST /axis/move_vel` | `{ axs_idx, end_vel }` | `AxisMoveVelData` |
| `axisMoveRel(axs_idx, rel_pos)` | `POST /axis/move_rel` | `{ axs_idx, rel_pos }` | `AxisMoveRelData` |
| `axisMotionDone(axs_idx, val)` | `POST /axis/motion_done` | `{ axs_idx, val }` | `AxisBoolData` |
| `axisQuickStop(axs_idx)` | `POST /axis/quick_stop` | `{ axs_idx }` | `AxisData` |
| `axisClearAlarms(axs_idx)` | `POST /axis/clear_alarms` | `{ axs_idx }` | `AxisData` |
| `axisGetAlarms(axs_idx)` | `POST /axis/get_alarms` | `{ axs_idx }` | `AxisAlarmsData` |
| `axisZero(axs_idx)` | `POST /axis/zero` | `{ axs_idx }` | `AxisData` |
| `axisGetCurrPos(axs_idx)` | `POST /axis/get_curr_pos` | `{ axs_idx }` | `AxisCurrPosData` |
| `axisWriteDigOut(axs_idx, bit_off, val)` | `POST /axis/write_dig_out` | `{ axs_idx, bit_off, val }` | `AxisDigOutData` |
| `axisSleep(axs_idx, t_tot)` | `POST /axis/sleep` | `{ axs_idx, t_tot }` | `AxisSleepData` |
| `axisSetSpd(axs_idx, prcn)` | `POST /axis/set_spd` | `{ axs_idx, prcn }` | `AxisSpdPrcnData` |
| `axisGetSpd(axs_idx)` | `POST /axis/get_spd` | `{ axs_idx }` | `AxisSpdPrcnData` |
| `axisMoveHome(axs_idx)` | `POST /axis/move_home` | `{ axs_idx }` | `AxisData` |
| `axisReadDigIn(axs_idx, bit_off, val)` | `POST /axis/read_dig_in` | `{ axs_idx, bit_off, val }` | `AxisDigOutData` |

---

## Axis Instant Queries (cached)

These endpoints return cached data immediately — no polling needed.

| Method | Endpoint | Response |
|--------|----------|----------|
| `axisGetCurrPosInst(axs_idx)` | `GET /axis/get_curr_pos_inst/{axs_idx}` | `AxisCurrPosData` |
| `axisGetAlarmsInst(axs_idx)` | `GET /axis/get_alarms_inst/{axs_idx}` | `AxisAlarmsData` |

---

## Group Control

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| `groupServoOn(grp_idx)` | `POST /group/servo_on` | `{ grp_idx }` | `GroupData` |
| `groupServoOff(grp_idx)` | `POST /group/servo_off` | `{ grp_idx }` | `GroupData` |
| `groupMovePos(grp_idx, end_pos, coord_type)` | `POST /group/move_pos` | `{ grp_idx, end_pos, coord_type }` | `GroupMovePosData` |
| `groupMoveRel(grp_idx, rel_pos, coord_type)` | `POST /group/move_rel` | `{ grp_idx, rel_pos, coord_type }` | `GroupMoveRelData` |
| `groupMotionDone(grp_idx, val)` | `POST /group/motion_done` | `{ grp_idx, val }` | `GroupBoolData` |
| `groupQuickStop(grp_idx)` | `POST /group/quick_stop` | `{ grp_idx }` | `GroupData` |
| `groupClearAlarms(grp_idx)` | `POST /group/clear_alarms` | `{ grp_idx }` | `GroupData` |
| `groupGetAlarms(grp_idx)` | `POST /group/get_alarms` | `{ grp_idx }` | `GroupAlarmsData` |
| `groupZero(grp_idx)` | `POST /group/zero` | `{ grp_idx }` | `GroupData` |
| `groupSleep(grp_idx, t_tot)` | `POST /group/sleep` | `{ grp_idx, t_tot }` | `GroupSleepData` |
| `groupSetSpdPrcn(grp_idx, prcn)` | `POST /group/set_spd_prcn` | `{ grp_idx, prcn }` | `GroupSpdPrcnData` |
| `groupGetSpdPrcn(grp_idx)` | `POST /group/get_spd_prcn` | `{ grp_idx }` | `GroupSpdPrcnData` |
| `groupMoveHome(grp_idx)` | `POST /group/move_home` | `{ grp_idx }` | `GroupData` |
| `groupGetBgnPos(grp_idx, coord_type)` | `POST /group/get_bgn_pos` | `{ grp_idx, coord_type }` | `GroupBgnPosData` |
| `groupGetCurrPos(grp_idx)` | `POST /group/get_curr_pos` | `{ grp_idx }` | `GroupCurrPosData` |
| `groupWriteDigOut(grp_idx, axs_idx, bit_off, val)` | `POST /group/write_dig_out` | `{ grp_idx, axs_idx, bit_off, val }` | `GroupDigOutData` |
| `groupEndEffEngage(grp_idx)` | `POST /group/end_eff_engage` | `{ grp_idx }` | `GroupData` |
| `groupEndEffEject(grp_idx)` | `POST /group/end_eff_eject` | `{ grp_idx }` | `GroupData` |
| `groupEndEffClear(grp_idx)` | `POST /group/end_eff_clear` | `{ grp_idx }` | `GroupData` |

---

## Group Instant Queries (cached)

| Method | Endpoint | Response |
|--------|----------|----------|
| `groupGetCurrPosInst(grp_idx)` | `GET /group/get_curr_pos_inst/{grp_idx}` | `GroupCurrPosData` |
| `groupGetAlarmsInst(grp_idx)` | `GET /group/get_alarms_inst/{grp_idx}` | `GroupAlarmsData` |
| `getStatusInst()` | `GET /status_inst` | `StatusData` |

---

## System Control

| Method | Endpoint | Response |
|--------|----------|----------|
| `clearAlarms()` | `POST /clear_alarms` | `MotnCmdData` |
| `emergencyStop()` | `POST /emergency_stop` | `MotnCmdData` |

---

## Conveyor Operations

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| `convSetSpd(cnv_idx, cnv_spd)` | `POST /conv/set_spd` | `{ cnv_idx, cnv_spd }` | `ConvSpdData` |
| `convCalibratePos(cnv_idx, cam_idx)` | `POST /conv/calibrate_pos` | `{ cnv_idx, cam_idx }` | `ConvCamData` |
| `convCamCalibratePos(grp_idx, cnv_idx, cam_idx)` | `POST /conv/cam_calibrate_pos` | `{ grp_idx, cnv_idx, cam_idx }` | `ConvCamData` |
| `groupConvIntercept(grp_idx, cnv_idx, prt_idx, label, drop_rz)` | `POST /group_conv/intercept` | `GroupConvInterceptData` | `GroupConvInterceptData` |
| `groupConvDescend(grp_idx, cnv_idx, coord_type)` | `POST /group_conv/descend` | `GroupConvData` | `GroupConvData` |
| `groupConvTrackPickup(grp_idx, cnv_idx, coord_type)` | `POST /group_conv/track_pickup` | `GroupConvData` | `GroupConvData` |
| `groupConvTrackDropoff(grp_idx, cnv_idx, coord_type)` | `POST /group_conv/track_dropoff` | `GroupConvData` | `GroupConvData` |
| `groupConvAscend(grp_idx, cnv_idx, coord_type)` | `POST /group_conv/ascend` | `GroupConvData` | `GroupConvData` |
| `groupConvPickup(grp_idx, cnv_idx, prt_idx, label, drop_rz)` | `POST /group_conv/pickup` | `GroupConvInterceptData` | `GroupConvInterceptData` |
| `groupConvInterceptPickup(...)` | `POST /group_conv/intercept_pickup` | `GroupConvInterceptData` | `GroupConvInterceptData` |
| `groupConvInterceptDropoff(...)` | `POST /group_conv/intercept_dropoff` | `GroupConvInterceptData` | `GroupConvInterceptData` |
| `groupConvDropoff(grp_idx, cnv_idx, prt_idx, label)` | `POST /group_conv/dropoff` | `GroupConvInterceptData` | `GroupConvInterceptData` |

---

## Container Operations

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| `contCalibratePos(cnt_idx, cam_idx)` | `POST /cont/calibrate_pos` | `{ cnt_idx, cam_idx }` | `ContCamData` |
| `contCamCalibratePos(grp_idx, cnt_idx, cam_idx)` | `POST /cont/cam_calibrate_pos` | `{ grp_idx, cnt_idx, cam_idx }` | `ContCamData` |
| `groupContIntercept(grp_idx, cnt_idx, prt_idx, label, drop_rz)` | `POST /group_cont/intercept` | `GroupContInterceptData` | `GroupContInterceptData` |
| `groupContDescend(grp_idx, cnt_idx)` | `POST /group_cont/descend` | `GroupContData` | `GroupContData` |
| `groupContTrackPickup(grp_idx, cnt_idx)` | `POST /group_cont/track_pickup` | `GroupContData` | `GroupContData` |
| `groupContTrackDropoff(grp_idx, cnt_idx)` | `POST /group_cont/track_dropoff` | `GroupContData` | `GroupContData` |
| `groupContAscend(grp_idx, cnt_idx)` | `POST /group_cont/ascend` | `GroupContData` | `GroupContData` |
| `groupContPickup(grp_idx, cnt_idx, prt_idx, drop_rz)` | `POST /group_cont/pickup` | `GroupContPickupIdxData` | `GroupContPickupIdxData` |
| `groupContDropoff(grp_idx, cnt_idx, prt_idx, label)` | `POST /group_cont/dropoff` | `GroupContInterceptData` | `GroupContInterceptData` |
| `groupContInterceptPickup(...)` | `POST /group_cont/intercept_pickup` | `GroupContPickupIdxData` | `GroupContPickupIdxData` |
| `groupContInterceptDropoff(...)` | `POST /group_cont/intercept_dropoff` | `GroupContPickupIdxData` | `GroupContPickupIdxData` |
| `groupContPickupIdx(grp_idx, cnt_idx, prt_idx, drop_rz, i_idx, j_idx, k_idx)` | `POST /group_cont/pickup_idx` | `GroupContPickupIdxData` | `GroupContPickupIdxData` |
| `groupContInterceptPickupIdx(...)` | `POST /group_cont/intercept_pickup_idx` | `GroupContPickupIdxData` | `GroupContPickupIdxData` |
| `contSetEmpty(cnt_idx)` | `POST /cont/set_empty` | `ContData` | `ContData` |
| `contSetFull(cnt_idx, prt_idx)` | `POST /cont/set_full` | `ContPartData` | `ContPartData` |
| `contNotEmpty(cnt_idx, val)` | `POST /cont/not_empty` | `ContBoolData` | `ContBoolData` |
| `contNotFull(cnt_idx, prt_idx, val)` | `POST /cont/not_full` | `ContPartBoolData` | `ContPartBoolData` |

---

## EtherCAT / COE Operations

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| `coeWriteU8(slv_idx, index, sub_index, val)` | `POST /coe/write_u8` | `CoeU8Data` | `CoeU8Data` |
| `coeReadU8(slv_idx, index, sub_index)` | `POST /coe/read_u8` | `CoeU8Data` | `CoeU8Data` |
| `coeWriteU16(...)` | `POST /coe/write_u16` | `CoeU16Data` | `CoeU16Data` |
| `coeReadU16(...)` | `POST /coe/read_u16` | `CoeU16Data` | `CoeU16Data` |
| `coeWriteU32(...)` | `POST /coe/write_u32` | `CoeU32Data` | `CoeU32Data` |
| `coeReadU32(...)` | `POST /coe/read_u32` | `CoeU32Data` | `CoeU32Data` |
| `setCia402OpMode(slv_idx, op_mode)` | `POST /cia402/set_op_mode` | `Cia402OpModeData` | `Cia402OpModeData` |
| `getNumberOfCoeObjects(slv_idx)` | `POST /coe/num_objects` | `{ slv_idx }` | `CoeNumObjectsData` |
| `getCoeObjectInfoInst(slv_idx, obj_idx, sub_index)` | `GET /coe/object_info_inst/...` | — | `CoeObjInfoData` |

---

## Polling Pattern

All POST endpoints follow this pattern:

1. `POST /endpoint` with `{ cmd_idx, ...payload }` → server acknowledges with `{ rslt, done: false }`
2. Poll `GET /endpoint/{cmd_idx}` every 50ms until `{ done: true, rslt: 0 }`
3. Default command budget: 40 polls (~2s, excluding HTTP request time), then timeout. Individual commands may specify a longer polling budget.

`requestOp()` uses 20 polls at 5-second intervals (100 seconds of polling, excluding HTTP request time) to allow EtherCAT slaves time to enter OP. This exceptional command deadline exceeds the API store's 60-second master circuit breaker, so the master breaker can abort it after 60 seconds if requests remain pending. The master breaker is the authoritative upper bound on continuous pending API work; it disables server actions until server state is reset. Poll intervals are intentionally conservative for `requestOp` and may be reduced after measuring backend cycle latency; routine HTTP requests are expected to complete in under 100ms.

Instant query endpoints (`*_Inst`) return cached data immediately via GET — no polling.
