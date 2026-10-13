# Controller API

The ARC backend provides a RESTful interface over HTTP, with all controller routes mounted under the `/api` prefix (configured via `src/lib/services/api-runtime.ts`).

> **Documentation and source note:** `docs/api/main.typ` and `docs/api/ref.json` have been synchronized against the Rust controller backend implementation in `backend_resources/adeeb_robotics_controller_dummy/src/`. All routes, asynchronous check endpoints (`GET /<endpoint>/<cmd_idx>`), instant queries, error codes, and configuration schemas reflect the authoritative backend structures.

## System and configuration

| Frontend method | HTTP route | Contract / status |
|---|---|---|
| `getApiInfo()` | `GET /` | Returns `{ "message": string }`; live verified. |
| `getSoftwareVersion()` | `GET /get_sw_release_version` | Live verified; returns software release version string. |
| `resetController()` | `POST /reset` | Implemented in backend `main.rs:2429`; resets controller state. |
| `getServerConfig()` | `GET /config/server` | Implemented in backend `main.rs:2836`; returns `{ address, port }`. |
| `setServerConfig()` | `POST /config/server` | Implemented in backend `main.rs:2874`; updates server config cookie. |
| `getConfig()` | `GET /get_config` | Returns the in-memory active configuration converted to user units (degrees and millimeters). It does not accept a filename or load a file. |
| `saveConfig(config, fileName)` | `POST /save_config` | JSON request is `{ "config": ..., "file_name": "..." }`. Replaces the in-memory configuration and writes it to the selected path. The backend responds with HTTP 200 and no response body. |
| `getConfigFiles()` | `GET /get_config_files` | Returns a JSON list of the `.yml` and `.yaml` filenames found in `config_files/`. |

For `POST /save_config`, an empty `file_name` writes to the configuration path
used when the backend started. By default this is
`./config_files/app_config.yml`; a path supplied as the backend's first command
line argument becomes the startup configuration path instead. A non-empty
`file_name` writes to `config_files/<file_name>`. The backend updates its
in-memory active configuration for either form. Configuration requests are
JSON; do not send `rslt`/`done` command fields with the config payload.

These are the only configuration-file routes currently implemented. There is
no `POST /load_config` (or file-specific GET route): selecting a filename from
`GET /get_config_files` does not load or activate that file. `GET /get_config`
continues to return the current in-memory configuration.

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
| Network and EtherCAT | `init_network`, `init_axes`, `req_preop`, `req_op`, `get_interfaces`, `get_number_of_slaves`, `coe_wr_u8`, `coe_rd_u8`, `coe_wr_u16`, `coe_rd_u16`, `coe_wr_u32`, `coe_rd_u32`, `set_cia402_op_mode`, `get_number_of_coe_objects`, `get_coe_object_info` |
| Position commands | `axis_get_curr_pos`, `group_get_curr_pos` |
| Conveyor, vision, and container | `conv_set_spd`, `conv_get_spd`, `conv_calibrate_pos`, `cont_calibrate_pos`, `conv_cam_calibrate_pos`, `cont_cam_calibrate_pos`, `group_conv_intercept_pickup`, `group_conv_intercept_dropoff`, `group_conv_descend`, `group_conv_track_pickup`, `group_conv_track_dropoff`, `group_conv_ascend`, `group_conv_pickup`, `group_conv_dropoff`, `group_cont_intercept_dropoff`, `group_cont_intercept_pickup`, `group_cont_intercept_pickup_idx`, `group_cont_descend`, `group_cont_track_dropoff`, `group_cont_track_pickup`, `group_cont_ascend`, `group_cont_dropoff`, `group_cont_pickup`, `group_cont_pickup_idx`, `cont_set_empty`, `cont_set_full`, `cont_not_empty`, `cont_not_full` |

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

All instant query routes execute synchronously on the controller server and return live state immediately.
