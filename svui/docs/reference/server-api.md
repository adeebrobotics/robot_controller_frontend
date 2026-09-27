# Controller API (ARC 0.0.15)

The running backend reports `0.0.15` from `GET /api/get_sw_release_version`.
The frontend's API base URL is `/api` (`src/lib/services/api-runtime.ts`), so paths
below are relative to that prefix unless shown as a full route.

> **Contract source note:** `docs/api/ref.json` describes ARC `0.0.8`, and the
> checked-in dummy backend has a different version and route set. Do not use
> either as the authoritative 0.0.15 route inventory. The live checks listed
> below verify route reachability, not every command's behavior.

## System and configuration

| Frontend method | HTTP route | Contract / status |
|---|---|---|
| `getApiInfo()` | `GET /` | Returns `{ "message": string }`; live verified. |
| `getSoftwareVersion()` | `GET /get_sw_release_version` | Live verified; returns version text (`0.0.15`). |
| `resetController()` | `POST /reset` | Called by the UI, but route is not confirmed against the 0.0.15 backend. See follow-up plan. |
| `getConfig()` | `GET /get_config` | Live verified; returns controller configuration JSON. |
| `saveConfig(config, fileName)` | `POST /save_config` | Live verified as a POST route; JSON request is `{ "config": ..., "file_name": "..." }`. |
| `getConfigFiles()` | `GET /get_config_files` | Live verified; returns a JSON list of filenames. |

The save filename defaults to an empty string, which requests the backend's
default/current configuration behavior. Config requests are JSON. Do not send
`rslt`/`done` command fields with the config payload.

## Asynchronous command protocol

Command routes use flat, underscore-separated names (for example,
`POST /axis_move_pos`), not nested paths such as `/axis/move_pos`.
`CommandClient` sends a POST with the command arguments plus `cmd_idx`, `rslt`,
and `done`, then polls `GET /{endpoint}/{cmd_idx}` until `done` is true or the
request times out. Each name below is the `{endpoint}` portion of those routes.

| Domain | Command endpoints |
|---|---|
| Axis motion | `axis_move_pos`, `axis_move_vel`, `axis_move_rel`, `axis_motion_done`, `axis_quick_stop`, `axis_move_home`, `axis_sleep`, `axis_set_spd_prcn`, `axis_get_spd_prcn` |
| Group motion | `group_move_pos`, `group_move_rel`, `group_motion_done`, `group_get_bgn_pos`, `group_quick_stop`, `group_move_home`, `group_sleep`, `group_set_spd_prcn`, `group_get_spd_prcn` |
| Axis/group control | `axis_servo_on`, `axis_servo_off`, `group_servo_on`, `group_servo_off`, `axis_clear_alarms`, `axis_get_alarms`, `group_clear_alarms`, `group_get_alarms`, `clear_alarms`, `axis_zero`, `group_zero`, `axis_write_dig_out`, `axis_read_dig_in`, `group_write_dig_out`, `group_end_eff_engage`, `group_end_eff_eject`, `group_end_eff_clear`, `emergency_stop` |
| Network and EtherCAT | `init_network`, `init_axes`, `req_preop`, `req_op`, `get_interfaces`, `get_number_of_slaves`, `coe_wr_u8`, `coe_rd_u8`, `coe_wr_u16`, `coe_rd_u16`, `coe_wr_u32`, `coe_rd_u32`, `set_cia402_op_mode`, `get_number_of_coe_objects` |
| Position commands | `axis_get_curr_pos`, `group_get_curr_pos` |
| Conveyor, vision, and container | `conv_set_spd`, `conv_get_spd`, `conv_calibrate_pos`, `cont_calibrate_pos`, `conv_cam_calibrate_pos`, `cont_cam_calibrate_pos`, `group_conv_intercept_pickup`, `group_conv_intercept_dropoff`, `group_conv_descend`, `group_conv_track_pickup`, `group_conv_track_dropoff`, `group_conv_ascend`, `group_conv_pickup`, `group_conv_dropoff`, `group_cont_intercept_dropoff`, `group_cont_intercept_pickup`, `group_cont_intercept_pickup_idx`, `group_cont_descend`, `group_cont_track_dropoff`, `group_cont_track_pickup`, `group_cont_ascend`, `group_cont_dropoff`, `group_cont_pickup`, `group_cont_pickup_idx`, `cont_set_empty`, `cont_set_full`, `cont_not_empty`, `cont_not_full` |

`conv_get_spd` is live-confirmed as a registered POST route (a `{}` probe was
rejected by its JSON data guard before the handler ran).

## Instant queries

These routes are direct GETs and do not use the command POST/poll sequence:

| Frontend method | Route |
|---|---|
| `getStatusInst()` | `GET /get_status_inst` |
| `axisGetCurrPosInst(axisIdx)` | `GET /axis_get_curr_pos_inst/{axisIdx}` |
| `groupGetCurrPosInst(groupIdx)` | `GET /group_get_curr_pos_inst/{groupIdx}` |
| `axisGetAlarmsInst(axisIdx)` | `GET /axis_get_alarms_inst/{axisIdx}` |
| `groupGetAlarmsInst(groupIdx)` | `GET /group_get_alarms_inst/{groupIdx}` |
| `getCoeObjectInfoInst(slvIdx, objIdx, subIndex)` | `GET /get_coe_object_info_inst/{slvIdx}/{objIdx}/{subIndex}` |

Position, status, and CoE object-info GET routes were live-probed successfully.

## Compatibility and cleanup plan

1. Obtain the 0.0.15 backend route table/source (or a read-only route listing),
   then compare every route above with that release. The dummy backend and the
   0.0.8 `ref.json` are not sufficient for deciding which production routes to
   remove.
2. Confirm `POST /reset` without invoking it on a live controller. If 0.0.15
   does not register it, replace the call with the supported reset operation or
   remove the reset UI action and service/API methods together.
3. Regenerate/replace `docs/api/ref.json` from the 0.0.15 backend source so it
   no longer presents 0.0.8 as current.
4. Review unused compatibility aliases and the unreferenced
   `createTelemetryStream()` SSE skeleton. They are frontend helpers, not
   duplicate backend routes; remove only after confirming there are no external
   consumers and the 0.0.15 server does not support them.

Do not remove routes based solely on the old dummy server or the 0.0.8 API
manifest. No redundant backend route was established by the current audit.
