#set page(
  paper: "us-letter",
  margin: (left: 10mm, right: 10mm, top: 10mm, bottom: 10mm),
  numbering: "-1-",
)

#grid(
  columns: (1fr),
  align: (left),
  image("Adeeb.png", width: 30%),
)
#align(
  center,
  text(20pt, rgb(21,76,140), weight:700)[
  Adeeb Robotics Controller Documentation
])

#show table.cell.where(y: 0): set text(
  fill: white,
  weight: "bold"
)
#set table(
  fill: (_, y) =>
    if y == 0 {
      rgb(21,76,140)
    },
  align: (x, y) => if x == 0 or y == 0 { left } else { left },
)

#show table.cell: it => {
  if it.y == 0 {
    set text(white)
    strong(it)
  } else if it.body == [] {
    pad(it.inset)[_N/A_]
  } else {
    it
  }
} 

#pagebreak()
#set heading(numbering: "1.")
#show outline.entry.where(
  level: 3
): set block(
  above: 4em,
  below: 4em,
  spacing: 4em,
)
#outline(
  title: "Table of Contents",
  indent: auto,
)

#pagebreak()

Version: 1.0.1 \          
Last Updated: 2026-09-27

= Introduction
This API provides a robust and flexible interface for interacting with motion control systems, including multi-axis drives, CNC platforms, and automation hardware. Whether you are developing custom machine logic, integrating with industrial controllers, or fine-tuning motion profiles, this API offers precise control over position, velocity, acceleration, and trajectory planning. It is designed for reliability, real-time responsiveness, and ease of integration across a variety of platforms and protocols.

== API Routing and Base Prefix
All controller API routes are mounted under the `/api` route prefix (for example, `/api/get_sw_release_version` and `/api/axis_move_pos`). Cross-Origin Resource Sharing (CORS) is enabled to support web-based clients.

== Asynchronous Command Protocol
Most operational endpoints follow an asynchronous request and polling pattern:
1. *Initiation:* A `POST /api/<endpoint>` request initiates the command. The payload includes command arguments along with tracking fields `cmd_idx: usize`, `rslt: u16`, and `done: bool`.
2. *Polling Completion:* The client polls `GET /api/<endpoint>/<cmd_idx>` where `<cmd_idx>` is the identifier returned by the initiation step. Polling continues until `done` is `true`.
3. *Success and Errors:* A successful execution returns `done == true` and `rslt == 0`. A non-zero `rslt` indicates an error code as documented in Appendix B (Motion Errors) and Appendix C (EtherCAT Errors). Active motion alarm codes are calculated as `rslt + 0x1000`.

== Instant Query Protocol
Instant query endpoints (ending in `_inst`) execute synchronously on the controller server and do not use the polling mechanism. Clients make a single `GET` request and receive the current status, position, or diagnostics immediately.

= System Information and Server Configuration

#table(
  columns: 4,
  [API Route], [Method], [Description], [Payload / Response],

  [`/`], [GET], [Root API greeting endpoint], [ApiResponse],
  [`/get_sw_release_version`], [GET], [Returns the current software release version string], [String],
  [`/reset`], [POST], [Triggers controller software reset], [],
  [`/config/server`], [GET], [Returns the current server IP and port configuration], [ServerConfigResponse],
  [`/config/server`], [POST], [Updates the server IP and port configuration (persisted in cookie)], [ServerConfig],
)

== Configuration Management

The configuration-file routes currently implemented by the backend are listed
below. `GET /get_config` returns the active in-memory configuration; it does
not load a named file. `GET /get_config_files` lists `.yml` and `.yaml` files
from `config_files/`, but there is currently no `POST /load_config` or other
route for loading a listed file.

#table(
  columns: 4,
  [API Route], [Method], [Description], [Payload / Response],

  [`/get_config`], [GET], [Returns the active controller configuration in user units], [Config],
  [`/save_config`], [POST], [Sets configuration and saves to YAML file], [ConfigSaveData],
  [`/get_config_files`], [GET], [Returns a list of available configuration files in config directory], [List of Strings],
)

`POST /save_config` accepts `{ "config": <Config>, "file_name": <String> }`
as JSON. It replaces the in-memory active configuration and writes the YAML
file. An empty `file_name` writes to the startup configuration path (by
default `./config_files/app_config.yml`; the backend can override this path
with its first command-line argument). A non-empty name writes to
`config_files/<file_name>`. The handler returns HTTP 200 with no response body.

= Network and EtherCAT Initialization

#table(
  columns: 4,
  [API Route], [Method], [Description], [Payload / Response],

  [`/init_network`], [POST], [Initiates EtherCAT network initialization], [EcatCmdData],
  [`/init_network/<cmd_idx>`], [GET], [Checks network initialization completion], [EcatCmdData],

  [`/get_interfaces`], [POST], [Initiates network interface enumeration request], [InterfacesData],
  [`/get_interfaces/<cmd_idx>`], [GET], [Checks interface enumeration completion], [InterfacesData],

  [`/init_axes`], [POST], [Initiates axes initialization and kinematics setup], [MotnCmdData],
  [`/init_axes/<cmd_idx>`], [GET], [Checks axes initialization completion], [MotnCmdData],

  [`/req_preop`], [POST], [Requests EtherCAT slaves transition to Pre-Operational mode], [EcatCmdData],
  [`/req_preop/<cmd_idx>`], [GET], [Checks Pre-Operational mode transition completion], [EcatCmdData],

  [`/req_op`], [POST], [Requests EtherCAT slaves transition to Operational mode], [EcatCmdData],
  [`/req_op/<cmd_idx>`], [GET], [Checks Operational mode transition completion], [EcatCmdData],

  [`/get_number_of_slaves`], [POST], [Initiates slave count request], [NumSlvsData],
  [`/get_number_of_slaves/<cmd_idx>`], [GET], [Checks slave count response], [NumSlvsData],
)

= Low-Level Control (CoE & CiA 402)
== CoE (CANopen over EtherCAT) Operations

#table(
  columns: 4,
  [API Route], [Method], [Description], [Payload / Response],

  [`/get_number_of_coe_objects`], [POST], [Initiates CoE object count request for a slave], [CoeNumObjData],
  [`/get_number_of_coe_objects/<cmd_idx>`], [GET], [Checks CoE object count completion], [CoeNumObjData],

  [`/get_coe_object_info`], [POST], [Initiates CoE object description lookup request], [CoeObjInfoData],
  [`/get_coe_object_info/<cmd_idx>`], [GET], [Checks CoE object description lookup completion], [CoeObjInfoData],

  [`/coe_rd_u8`], [POST], [Initiates 8-bit CoE object read request], [CoeU8Data],
  [`/coe_rd_u8/<cmd_idx>`], [GET], [Checks 8-bit CoE object read completion], [CoeU8Data],

  [`/coe_rd_u16`], [POST], [Initiates 16-bit CoE object read request], [CoeU16Data],
  [`/coe_rd_u16/<cmd_idx>`], [GET], [Checks 16-bit CoE object read completion], [CoeU16Data],

  [`/coe_rd_u32`], [POST], [Initiates 32-bit CoE object read request], [CoeU32Data],
  [`/coe_rd_u32/<cmd_idx>`], [GET], [Checks 32-bit CoE object read completion], [CoeU32Data],

  [`/coe_wr_u8`], [POST], [Initiates 8-bit CoE object write request], [CoeU8Data],
  [`/coe_wr_u8/<cmd_idx>`], [GET], [Checks 8-bit CoE object write completion], [CoeU8Data],

  [`/coe_wr_u16`], [POST], [Initiates 16-bit CoE object write request], [CoeU16Data],
  [`/coe_wr_u16/<cmd_idx>`], [GET], [Checks 16-bit CoE object write completion], [CoeU16Data],

  [`/coe_wr_u32`], [POST], [Initiates 32-bit CoE object write request], [CoeU32Data],
  [`/coe_wr_u32/<cmd_idx>`], [GET], [Checks 32-bit CoE object write completion], [CoeU32Data],

  [`/set_cia402_op_mode`], [POST], [Initiates setting CiA 402 drive operation mode], [Cia402OpModeData],
  [`/set_cia402_op_mode/<cmd_idx>`], [GET], [Checks setting CiA 402 drive operation mode completion], [Cia402OpModeData],
)

= Motion Control
== Axis Control

#table(
  columns: 4,
  [API Route], [Method], [Description], [Payload / Response],

  [`/axis_servo_on`], [POST], [Initiates servo on (power enable) request for axis], [AxisData],
  [`/axis_servo_on/<cmd_idx>`], [GET], [Checks servo on completion], [AxisData],

  [`/axis_servo_off`], [POST], [Initiates servo off (power disable) request for axis], [AxisData],
  [`/axis_servo_off/<cmd_idx>`], [GET], [Checks servo off completion], [AxisData],

  [`/axis_move_pos`], [POST], [Initiates absolute target position move], [AxisMovePosData],
  [`/axis_move_pos/<cmd_idx>`], [GET], [Checks absolute target position move completion], [AxisMovePosData],

  [`/axis_move_vel`], [POST], [Initiates continuous velocity move], [AxisMoveVelData],
  [`/axis_move_vel/<cmd_idx>`], [GET], [Checks velocity move command acceptance], [AxisMoveVelData],

  [`/axis_move_rel`], [POST], [Initiates relative position move], [AxisMoveRelData],
  [`/axis_move_rel/<cmd_idx>`], [GET], [Checks relative position move completion], [AxisMoveRelData],

  [`/axis_move_home`], [POST], [Initiates homing motion for axis], [AxisData],
  [`/axis_move_home/<cmd_idx>`], [GET], [Checks homing motion completion], [AxisData],

  [`/axis_get_curr_pos`], [POST], [Initiates request to retrieve current axis position], [AxisCurrPosData],
  [`/axis_get_curr_pos/<cmd_idx>`], [GET], [Checks request and retrieves current axis position], [AxisCurrPosData],

  [`/axis_write_dig_out`], [POST], [Appends a digital output write command to axis queue], [AxisDigData],
  [`/axis_write_dig_out/<cmd_idx>`], [GET], [Checks digital output command completion], [AxisDigData],

  [`/axis_read_dig_in`], [POST], [Reads digital input bit state for axis], [AxisDigData],
  [`/axis_read_dig_in/<cmd_idx>`], [GET], [Checks digital input bit read completion], [AxisDigData],

  [`/axis_motion_done`], [POST], [Initiates check whether axis motion is completed], [AxisBoolData],
  [`/axis_motion_done/<cmd_idx>`], [GET], [Returns whether axis motion is completed], [AxisBoolData],

  [`/axis_quick_stop`], [POST], [Initiates emergency deceleration stop for axis], [AxisData],
  [`/axis_quick_stop/<cmd_idx>`], [GET], [Checks quick stop completion], [AxisData],

  [`/axis_clear_alarms`], [POST], [Initiates clearing active alarms for axis], [AxisData],
  [`/axis_clear_alarms/<cmd_idx>`], [GET], [Checks clearing alarms completion], [AxisData],

  [`/axis_get_alarms`], [POST], [Initiates getting active alarms for axis], [AxisAlarmsData],
  [`/axis_get_alarms/<cmd_idx>`], [GET], [Checks active alarms retrieval completion], [AxisAlarmsData],

  [`/axis_zero`], [POST], [Initiates zeroing / calibration of axis position], [AxisData],
  [`/axis_zero/<cmd_idx>`], [GET], [Checks zeroing completion], [AxisData],

  [`/axis_sleep`], [POST], [Appends a dwell / sleep duration to axis motion queue], [AxisSleepData],
  [`/axis_sleep/<cmd_idx>`], [GET], [Checks sleep duration completion], [AxisSleepData],

  [`/axis_set_spd_prcn`], [POST], [Sets axis speed profile limit as percentage of maximum], [AxisSpdPrcnData],
  [`/axis_set_spd_prcn/<cmd_idx>`], [GET], [Checks speed percentage set completion], [AxisSpdPrcnData],

  [`/axis_get_spd_prcn`], [POST], [Retrieves axis speed percentage limit], [AxisSpdPrcnData],
  [`/axis_get_spd_prcn/<cmd_idx>`], [GET], [Checks speed percentage retrieval completion], [AxisSpdPrcnData],
)

== Group Control

#table(
  columns: 4,
  [API Route], [Method], [Description], [Payload / Response],

  [`/group_servo_on`], [POST], [Initiates servo on for all axes in group], [GroupData],
  [`/group_servo_on/<cmd_idx>`], [GET], [Checks group servo on completion], [GroupData],

  [`/group_servo_off`], [POST], [Initiates servo off for all axes in group], [GroupData],
  [`/group_servo_off/<cmd_idx>`], [GET], [Checks group servo off completion], [GroupData],

  [`/group_move_pos`], [POST], [Appends multi-axis position trajectory move in Joint/World frame], [GroupMovePosData],
  [`/group_move_pos/<cmd_idx>`], [GET], [Checks group position move completion], [GroupMovePosData],

  [`/group_move_rel`], [POST], [Appends relative displacement trajectory move], [GroupMoveRelData],
  [`/group_move_rel/<cmd_idx>`], [GET], [Checks group relative move completion], [GroupMoveRelData],

  [`/group_move_home`], [POST], [Initiates group homing movement], [GroupData],
  [`/group_move_home/<cmd_idx>`], [GET], [Checks group homing movement completion], [GroupData],

  [`/group_get_bgn_pos`], [POST], [Requests trajectory queue start position for next append], [GroupBgnPosData],
  [`/group_get_bgn_pos/<cmd_idx>`], [GET], [Checks trajectory queue start position response], [GroupBgnPosData],

  [`/group_get_curr_pos`], [POST], [Requests current joint and Cartesian positions of group], [GroupCurrPosData],
  [`/group_get_curr_pos/<cmd_idx>`], [GET], [Checks current position response], [GroupCurrPosData],

  [`/group_write_dig_out`], [POST], [Appends digital output write command to group queue], [GroupDigData],
  [`/group_write_dig_out/<cmd_idx>`], [GET], [Checks group digital output command completion], [GroupDigData],

  [`/group_motion_done`], [POST], [Initiates check whether group trajectory has completed], [GroupBoolData],
  [`/group_motion_done/<cmd_idx>`], [GET], [Returns whether group trajectory has completed], [GroupBoolData],

  [`/group_quick_stop`], [POST], [Initiates quick deceleration stop for group], [GroupData],
  [`/group_quick_stop/<cmd_idx>`], [GET], [Checks group quick stop completion], [GroupData],

  [`/group_clear_alarms`], [POST], [Initiates clearing alarms for all axes in group], [GroupData],
  [`/group_clear_alarms/<cmd_idx>`], [GET], [Checks group clear alarms completion], [GroupData],

  [`/group_get_alarms`], [POST], [Initiates retrieving alarms for all axes in group], [GroupAlarmsData],
  [`/group_get_alarms/<cmd_idx>`], [GET], [Checks group alarms response], [GroupAlarmsData],

  [`/group_zero`], [POST], [Initiates group position zeroing / calibration], [GroupData],
  [`/group_zero/<cmd_idx>`], [GET], [Checks group position zeroing completion], [GroupData],

  [`/group_sleep`], [POST], [Appends a dwell duration to group trajectory queue], [GroupSleepData],
  [`/group_sleep/<cmd_idx>`], [GET], [Checks group dwell duration completion], [GroupSleepData],

  [`/group_set_spd_prcn`], [POST], [Sets group profile velocity/accel percentage of maximum], [GroupSpdPrcnData],
  [`/group_set_spd_prcn/<cmd_idx>`], [GET], [Checks group speed percentage set completion], [GroupSpdPrcnData],

  [`/group_get_spd_prcn`], [POST], [Retrieves group speed profile percentage], [GroupSpdPrcnData],
  [`/group_get_spd_prcn/<cmd_idx>`], [GET], [Checks group speed percentage retrieval completion], [GroupSpdPrcnData],

  [`/group_end_eff_engage`], [POST], [Appends end effector engagement actuation to group queue], [GroupData],
  [`/group_end_eff_engage/<cmd_idx>`], [GET], [Checks end effector engagement completion], [GroupData],

  [`/group_end_eff_eject`], [POST], [Appends end effector ejection actuation to group queue], [GroupData],
  [`/group_end_eff_eject/<cmd_idx>`], [GET], [Checks end effector ejection completion], [GroupData],

  [`/group_end_eff_clear`], [POST], [Appends clearing end effector actuation states], [GroupData],
  [`/group_end_eff_clear/<cmd_idx>`], [GET], [Checks end effector clear completion], [GroupData],

  [`/clear_alarms`], [POST], [Initiates clearing all alarms across entire system], [MotnCmdData],
  [`/clear_alarms/<cmd_idx>`], [GET], [Checks global clear alarms completion], [MotnCmdData],

  [`/emergency_stop`], [POST], [Triggers immediate emergency stop on all motion], [MotnCmdData],
  [`/emergency_stop/<cmd_idx>`], [GET], [Checks emergency stop execution status], [MotnCmdData],
)

== Conveyor Operations

#table(
  columns: 4,
  [API Route], [Method], [Description], [Payload / Response],

  [`/conv_set_spd`], [POST], [Sets speed of designated conveyor axis], [ConvSpdData],
  [`/conv_set_spd/<cmd_idx>`], [GET], [Checks setting conveyor speed completion], [ConvSpdData],

  [`/conv_get_spd`], [POST], [Requests speed of designated conveyor axis], [ConvSpdData],
  [`/conv_get_spd/<cmd_idx>`], [GET], [Checks conveyor speed retrieval response], [ConvSpdData],

  [`/conv_calibrate_pos`], [POST], [Initiates conveyor camera position calibration], [ConvCamData],
  [`/conv_calibrate_pos/<cmd_idx>`], [GET], [Checks conveyor camera position calibration completion], [ConvCamData],

  [`/conv_cam_calibrate_pos`], [POST], [Initiates group-assisted conveyor camera calibration], [GroupConvCamData],
  [`/conv_cam_calibrate_pos/<cmd_idx>`], [GET], [Checks group conveyor camera calibration completion], [GroupConvCamData],

  [`/group_conv_intercept_pickup`], [POST], [Initiates dynamic conveyor tracking and pickup calculation], [GroupConvPickupData],
  [`/group_conv_intercept_pickup/<cmd_idx>`], [GET], [Checks conveyor intercept pickup completion], [GroupConvPickupData],

  [`/group_conv_intercept_dropoff`], [POST], [Initiates dynamic conveyor tracking and dropoff calculation], [GroupConvDropoffData],
  [`/group_conv_intercept_dropoff/<cmd_idx>`], [GET], [Checks conveyor intercept dropoff completion], [GroupConvDropoffData],

  [`/group_conv_descend`], [POST], [Appends descent trajectory onto conveyor surface], [GroupConvData],
  [`/group_conv_descend/<cmd_idx>`], [GET], [Checks conveyor descent completion], [GroupConvData],

  [`/group_conv_track_pickup`], [POST], [Tracks conveyor motion synchronously while engaging gripper], [GroupConvData],
  [`/group_conv_track_pickup/<cmd_idx>`], [GET], [Checks conveyor tracking pickup completion], [GroupConvData],

  [`/group_conv_track_dropoff`], [POST], [Tracks conveyor motion synchronously while ejecting part], [GroupConvData],
  [`/group_conv_track_dropoff/<cmd_idx>`], [GET], [Checks conveyor tracking dropoff completion], [GroupConvData],

  [`/group_conv_ascend`], [POST], [Appends ascent trajectory away from conveyor surface], [GroupConvData],
  [`/group_conv_ascend/<cmd_idx>`], [GET], [Checks conveyor ascent completion], [GroupConvData],

  [`/group_conv_pickup`], [POST], [Executes complete composite conveyor pickup sequence], [GroupConvPickupData],
  [`/group_conv_pickup/<cmd_idx>`], [GET], [Checks composite conveyor pickup completion], [GroupConvPickupData],

  [`/group_conv_dropoff`], [POST], [Executes complete composite conveyor dropoff sequence], [GroupConvDropoffData],
  [`/group_conv_dropoff/<cmd_idx>`], [GET], [Checks composite conveyor dropoff completion], [GroupConvDropoffData],
)

== Container Operations

#table(
  columns: 4,
  [API Route], [Method], [Description], [Payload / Response],

  [`/cont_calibrate_pos`], [POST], [Initiates container camera position calibration], [ContCamData],
  [`/cont_calibrate_pos/<cmd_idx>`], [GET], [Checks container camera position calibration completion], [ContCamData],

  [`/cont_cam_calibrate_pos`], [POST], [Initiates group-assisted container camera calibration], [GroupContCamData],
  [`/cont_cam_calibrate_pos/<cmd_idx>`], [GET], [Checks group container camera calibration completion], [GroupContCamData],

  [`/group_cont_intercept_dropoff`], [POST], [Calculates trajectory and intercepts container drop-off position], [GroupContDropoffData],
  [`/group_cont_intercept_dropoff/<cmd_idx>`], [GET], [Checks container drop-off intercept completion], [GroupContDropoffData],

  [`/group_cont_intercept_pickup`], [POST], [Calculates trajectory and intercepts container pick-up position], [GroupContPickupData],
  [`/group_cont_intercept_pickup/<cmd_idx>`], [GET], [Checks container pick-up intercept completion], [GroupContPickupData],

  [`/group_cont_intercept_pickup_idx`], [POST], [Calculates container pickup intercept at specific (i,j,k) grid slot], [GroupContPickupIdxData],
  [`/group_cont_intercept_pickup_idx/<cmd_idx>`], [GET], [Checks indexed container pickup intercept completion], [GroupContPickupIdxData],

  [`/group_cont_descend`], [POST], [Appends descent trajectory into container cell], [GroupContData],
  [`/group_cont_descend/<cmd_idx>`], [GET], [Checks container descent completion], [GroupContData],

  [`/group_cont_track_dropoff`], [POST], [Executes part placement at container location], [GroupContData],
  [`/group_cont_track_dropoff/<cmd_idx>`], [GET], [Checks container placement completion], [GroupContData],

  [`/group_cont_track_pickup`], [POST], [Executes part capture at container location], [GroupContData],
  [`/group_cont_track_pickup/<cmd_idx>`], [GET], [Checks container capture completion], [GroupContData],

  [`/group_cont_ascend`], [POST], [Appends ascent trajectory out of container cell], [GroupContData],
  [`/group_cont_ascend/<cmd_idx>`], [GET], [Checks container ascent completion], [GroupContData],

  [`/group_cont_dropoff`], [POST], [Executes composite container dropoff cycle], [GroupContDropoffData],
  [`/group_cont_dropoff/<cmd_idx>`], [GET], [Checks composite container dropoff completion], [GroupContDropoffData],

  [`/group_cont_pickup`], [POST], [Executes composite container pickup cycle], [GroupContPickupData],
  [`/group_cont_pickup/<cmd_idx>`], [GET], [Checks composite container pickup completion], [GroupContPickupData],

  [`/group_cont_pickup_idx`], [POST], [Executes composite container pickup at specific (i,j,k) grid slot], [GroupContPickupIdxData],
  [`/group_cont_pickup_idx/<cmd_idx>`], [GET], [Checks composite indexed container pickup completion], [GroupContPickupIdxData],

  [`/cont_set_empty`], [POST], [Resets internal container fill count to empty], [ContData],
  [`/cont_set_empty/<cmd_idx>`], [GET], [Checks container empty reset completion], [ContData],

  [`/cont_set_full`], [POST], [Sets internal container fill count to full with specified part type], [ContPartData],
  [`/cont_set_full/<cmd_idx>`], [GET], [Checks container full set completion], [ContPartData],

  [`/cont_not_empty`], [POST], [Queries whether container currently holds one or more parts], [ContBoolData],
  [`/cont_not_empty/<cmd_idx>`], [GET], [Returns whether container is not empty], [ContBoolData],

  [`/cont_not_full`], [POST], [Queries whether container can accept additional parts of given type], [ContPartBoolData],
  [`/cont_not_full/<cmd_idx>`], [GET], [Returns whether container is not full], [ContPartBoolData],
)

= Instant Query Endpoints
Instant queries run synchronously on the controller server and do not require polling. They return current real-time data immediately.

#table(
  columns: 4,
  [API Route], [Method], [Description], [Response],

  [`/axis_get_curr_pos_inst/<axs_idx>`], [GET], [Returns current position of specified axis], [AxisCurrPosData],
  [`/group_get_curr_pos_inst/<grp_idx>`], [GET], [Returns current joint and Cartesian positions of group], [GroupCurrPosData],
  [`/axis_get_alarms_inst/<axs_idx>`], [GET], [Returns active alarm codes for specified axis], [AxisAlarmsData],
  [`/group_get_alarms_inst/<grp_idx>`], [GET], [Returns active alarm codes across specified group], [GroupAlarmsData],
  [`/get_coe_object_info_inst/<slv_idx>/<obj_idx>/<sub_index>`], [GET], [Returns CoE object metadata directly from slave], [CoeObjInfoData],
  [`/get_status_inst`], [GET], [Returns composite real-time status of all axes and groups], [StatusData],
)

= Configuration File Specification
Configuration is defined in YAML (`app_config.yml`) and serialized to JSON across the API. All user-facing angular values are in degrees and linear dimensions in millimeters.

== Server Configuration
#table(
  columns: 4,
  [Field], [Type], [Description], [Default],
  [`ip`], [Array of 4 unsigned 8-bit integers], [Server IPv4 bind address], [`[0, 0, 0, 0]`],
  [`port`], [16-bit unsigned integer], [Server listening port], [`55000`],
)

== Debug Configuration
#table(
  columns: 4,
  [Field], [Type], [Description], [Default],
  [`log_level`], [8-bit unsigned integer], [Logging verbosity level (0 = quiet, higher = verbose)], [`0`],
)

== Ethernet Configuration
#table(
  columns: 4,
  [Field], [Type], [Description], [Default],
  [`interface_name`], [Optional String], [Network adapter interface name (e.g., "eth0")], [`None`],
  [`prioritize_usr_space_eth_drv`], [Boolean], [If true, prioritizes user-space raw socket / driver], [`true`],
)

== EtherCAT Configuration
#table(
  columns: 5,
  [Field], [Type], [Description], [Unit], [Default],
  [`esi_file_path`], [String], [Path to EtherCAT Slave Information (ESI) directory], [], [`"ESI/"`],
  [`prioritize_esi_config`], [Boolean], [If true, prioritizes ESI file over slave EEPROM], [], [`true`],
  [`dc_sync_mode`], [String / Enum], [Distributed clock synchronization mode (`MasterShift` or `SlaveShift`)], [], [`MasterShift`],
  [`cycle_time`], [32-bit unsigned integer], [Bus cycle time (multiples of 250 us required)], [us], [`4000`],
  [`shift_time`], [32-bit unsigned integer], [DC master frame send offset as percentage of cycle time], [%], [`30`],
  [`rx_frame_timeout`], [Optional 32-bit unsigned integer], [Packet receive timeout (Linux/macOS only)], [us], [`12000`],
)

== Move Parameters (MoveParams)
Global limits applied to trajectory generation:
#table(
  columns: 5,
  [Profile], [Field], [Type], [Description], [Units],
  table.cell(rowspan: 4)[`rotational`], [`max_vel`], [64-bit float], [Maximum angular velocity], [deg/s],
  [`max_acc`], [64-bit float], [Maximum angular acceleration], [deg/s²],
  [`max_dec`], [64-bit float], [Maximum angular deceleration], [deg/s²],
  [`max_jrk`], [64-bit float], [Maximum angular jerk], [deg/s³],

  table.cell(rowspan: 4)[`linear`], [`max_vel`], [64-bit float], [Maximum linear velocity], [mm/s],
  [`max_acc`], [64-bit float], [Maximum linear acceleration], [mm/s²],
  [`max_dec`], [64-bit float], [Maximum linear deceleration], [mm/s²],
  [`max_jrk`], [64-bit float], [Maximum linear jerk], [mm/s³],
)

== Axes Configuration
#table(
  columns: 5,
  [Field], [Type], [Description], [Unit], [Default],
  [`enco_offst`], [32-bit signed integer], [Encoder zero position offset], [tics], [`0`],
  [`enco_resol`], [Optional 8-bit unsigned integer], [Encoder resolution in bits (typically 20)], [bits], [`20`],
  [`rated_trq`], [Optional 32-bit unsigned integer], [Motor rated torque], [mN·m], [`1270`],
  [`gear_ratio`], [64-bit float], [Gear reduction ratio (motor rev / mechanism unit)], [], [`1.0`],
  [`slv_idx`], [Optional Unsigned Integer], [EtherCAT slave index (if None, axis is virtual)], [], [`None`],
  [`linear`], [Optional Boolean], [Flag specifying if axis is linear (`true`) or rotational (`false`)], [], [`false`],
  [`min_pos`], [Optional 64-bit float], [Lower software travel limit], [deg or mm], [`None`],
  [`max_pos`], [Optional 64-bit float], [Upper software travel limit], [deg or mm], [`None`],
)

== Group Configuration
#table(
  columns: 4,
  [Field], [Type], [Description], [Unit],
  [`axs_idx_vec`], [Vector of Unsigned Integers], [Zero-indexed list of axis indices comprising robot group], [],
  [`pos`], [Array of 6 64-bit floats], [Base mount position $[x, y, z, R_x, R_y, R_z]$ relative to world origin], [mm, deg],
  [`blending`], [Optional String], [Trajectory corner blending algorithm], [],
  [`group_type`], [GroupType Enum], [Kinematics configuration (`Delta`, `SerialDH`, or `Gantry`)], [],
  [`world_limits_type`], [Optional WorldLimitsType], [Cartesian workspace boundary limit definitions], [],
  [`end_eff`], [Optional EndEffConfig], [End-effector tooling digital outputs and type], [],
  [`model_name`], [Optional String], [3D mesh asset model directory name in UI for rendering], [],
  [`world_type`], [WorldType Enum], [Cartesian coordinate convention (`XYZ`, `XYZRz`, or `XYZRxyz`)], [],
)

=== World Limits: CylindricalZConfig
#table(
  columns: 4,
  [Field], [Type], [Description], [Unit],
  [`z_min`], [64-bit float], [Minimum allowable Cartesian Z elevation], [mm],
  [`z_max`], [64-bit float], [Maximum allowable Cartesian Z elevation], [mm],
  [`r_xy_max`], [64-bit float], [Maximum radial radius in XY plane from robot Z-axis], [mm],
)

=== Group Kinematics Types
#table(
  columns: 4,
  [Type], [Field], [Data Type], [Unit],
  table.cell(rowspan: 12)[`DeltaConfig`], [`base_radius`], [64-bit float], [mm],
  [`base_offset`], [64-bit float], [mm],
  [`upper_arm_length`], [64-bit float], [mm],
  [`lower_arm_length`], [64-bit float], [mm],
  [`platform_offset`], [64-bit float], [mm],
  [`platform_radius`], [64-bit float], [mm],
  [`motor_angles`], [Array of 3 64-bit floats], [deg],
  [`upper_arm_mass`], [64-bit float], [kg],
  [`lower_arm_mass`], [64-bit float], [kg],
  [`lower_plate_mass`], [64-bit float], [kg],
  [`upper_arm_cm_radius`], [64-bit float], [mm],
  [`upper_arm_cm_inertia`], [64-bit float], [kg·mm²],

  table.cell(rowspan: 5)[`SerialDHConfig`], [`theta`], [Vector of 64-bit floats], [deg],
  [`a`], [Vector of 64-bit floats], [mm],
  [`d`], [Vector of 64-bit floats], [mm],
  [`alpha`], [Vector of 64-bit floats], [deg],
  [`joint_type`], [Vector of JointType (`Revolute` or `Prismatic`)], [],

  [`GantryConfig`], [—], [Cartesian gantry parameters], [],
)

=== End-Effector Configuration (EndEffConfig)
#table(
  columns: 4,
  [Field], [Type], [Description], [Default],
  [`type`], [Optional EndEffType], [Tooling type: `Suction` (enables rotation alignment) or `Gripper`], [`Suction`],
  [`engage`], [DigSignal], [Digital output signal specification to engage tool], [],
  [`eject`], [Optional DigSignal], [Digital output signal specification to eject / release tool], [`None`],
)

==== Digital Signal Specification (DigSignal)
#table(
  columns: 4,
  [Field], [Type], [Description], [Unit],
  [`axs_idx`], [Unsigned Integer], [Index of axis or I/O coupler slave hosting the bit], [],
  [`bit_off`], [8-bit unsigned integer], [Bit position offset within output register], [bit],
  [`delay`], [64-bit float], [Actuation delay time before proceeding with trajectory], [s],
)

== Camera Configuration
#table(
  columns: 4,
  [Field], [Type], [Description], [Unit],
  [`id`], [String], [Camera hardware identifier string (<Vendor>-<Serial>)], [],
  [`exposure_time`], [64-bit float], [Sensor exposure shutter duration], [us],
  [`pixel_size`], [64-bit float], [Physical sensor pixel pitch size], [um],
  [`focal_length`], [64-bit float], [Optics lens focal length], [mm],
  [`pos`], [Array of 6 64-bit floats], [Optical frame pose relative to world $[x, y, z, R_x, R_y, R_z]$], [mm, deg],
  [`fixed_image_path`], [Optional String], [Path to mock image file for simulated vision operation], [],
)

== Conveyor Configuration
#table(
  columns: 4,
  [Field], [Type], [Description], [Unit],
  [`width`], [64-bit float], [Conveyor belt width], [mm],
  [`length`], [64-bit float], [Conveyor belt travel length], [mm],
  [`cam_idx_vec`], [Vector of Unsigned Integers], [Indices of cameras tracking parts on this conveyor], [],
  [`pos`], [Array of 6 64-bit floats], [Conveyor frame origin and orientation relative to world $[x, y, z, R_x, R_y, R_z]$], [mm, deg],
  [`descend_dist`], [64-bit float], [Descent and ascent standoff travel distance during pickup/dropoff], [mm],
)

== Container Configuration
#table(
  columns: 4,
  [Field], [Type], [Description], [Unit],
  [`width`], [64-bit float], [Container interior cavity width], [mm],
  [`length`], [64-bit float], [Container interior cavity length], [mm],
  [`height`], [64-bit float], [Container interior cavity height], [mm],
  [`width_space`], [64-bit float], [Grid slot clearance spacing along width axis], [mm],
  [`length_space`], [64-bit float], [Grid slot clearance spacing along length axis], [mm],
  [`cam_idx_vec`], [Vector of Unsigned Integers], [Indices of cameras calibrated against container], [],
  [`pos`], [Array of 6 64-bit floats], [Container corner frame position relative to world], [mm, deg],
  [`descend_dist`], [64-bit float], [Descent travel clearance distance into compartment], [mm],
)

== Part Specification
#table(
  columns: 4,
  [Field], [Type], [Description], [Unit],
  [`width`], [64-bit float], [Part physical bounding box width], [mm],
  [`length`], [64-bit float], [Part physical bounding box length], [mm],
  [`height`], [64-bit float], [Part physical bounding box height], [mm],
  [`mass`], [64-bit float], [Part payload mass], [kg],
  [`inertia_zz`], [64-bit float], [Mass moment of inertia about Z-axis], [kg·mm²],
  [`label`], [String], [Visual text or mark orientation classifier ("", "alphabetic", "alphanumeric", or "text")], [],
  [`max_linear_error`], [64-bit float], [Allowable vision dimensional error margin], [%],
)

== Cycle Automation Configuration
#table(
  columns: 4,
  [Field], [Type], [Description], [Unit],
  [`grp_idx`], [Unsigned Integer], [Index of robot group executing automated cycle], [],
  [`cnv_idx`], [Unsigned Integer], [Index of conveyor involved in transfer], [],
  [`cnt_idx`], [Unsigned Integer], [Index of container involved in transfer], [],
  [`prt_idx`], [Unsigned Integer], [Part type index being manipulated], [],
  [`prcn`], [8-bit unsigned integer], [Trajectory precision / profile velocity percentage (1-100)], [%],
  [`cnv_pickup_timeout`], [64-bit float], [Maximum duration to wait for vision part trigger before timeout], [s],
  [`cnv_spd`], [Optional 64-bit float], [Predetermined conveyor belt speed (eliminates camera requirement for placement)], [mm/s],
  [`cycle_type`], [CycleType Enum], [Transfer flow direction: `CnvToCnt` (Conveyor to Container) or `CntToCnv`], [],
  [`start_signal`], [DigSignal], [Digital input condition triggering cycle execution], [],
  [`done_signal`], [DigSignal], [Digital output signal pulsed upon cycle completion], [],
)

= Diagram Quantities

#grid(
  columns: (auto,auto),
  rows:(auto,auto),
  align: (right),

  table(
  columns: (auto,auto),

  [Symbol],[Description],
  table.cell(inset: 10pt)[\u{03C6}#sub[i]],[Leg Angle],
  table.cell(inset: 10pt)[\u{03B8}#sub[i]],[Joint Angle],
  table.cell(inset: 10pt)[r#sub[b]],[Base Radius],
  table.cell(inset: 10pt)[O#sub[b]],[Base Offset],
  table.cell(inset: 10pt)[l#sub[b]],[Base Leg Length],
  table.cell(inset: 10pt)[l#sub[p]],[Platform Leg Length],
  table.cell(inset: 10pt)[O#sub[p]],[Platform Offset],
  table.cell(inset: 10pt)[r#sub[p]],[Platform Radius],
),
image("delta_diagram.png", width: 70%),
)

= Workspace Coordinate System Defines
#grid(
  columns: (1fr),
  align: (center),
  image("ARC workspace coord system defines.png", width: 80%),
)

= Appendix A: Payload Details

All command data structures transmitted across asynchronous routes include `cmd_idx: usize`, `rslt: u16`, and `done: bool`.

#table(
  columns: 5,
  [Payload Structure], [Field], [Description], [Type], [Unit],

  table.cell(rowspan: 3)[`EcatCmdData`],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [EtherCAT result code (See Appendix C)], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 3)[`MotnCmdData`],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Motion result code (See Appendix B)], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 4)[`NumSlvsData`],
  [`num_slaves`], [Number of detected EtherCAT slaves], [Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 4)[`InterfacesData`],
  [`interfaces`], [List of available network interface adapter names], [Vector of Strings], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 4)[`AxisData`],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code (See Appendix B)], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`AxisBoolData`],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`val`], [Boolean query result (e.g. motion done)], [Boolean], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`AxisMovePosData`],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`end_pos`], [Target absolute position], [64-bit Float], [deg or mm],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`AxisMoveVelData`],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`end_vel`], [Target velocity], [64-bit Float], [deg/s or mm/s],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`AxisMoveRelData`],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`rel_pos`], [Relative displacement step], [64-bit Float], [deg or mm],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`AxisCurrPosData`],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`curr_pos`], [Current actual axis position], [64-bit Float], [deg or mm],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 6)[`AxisDigData`],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`bit_off`], [Bit offset position], [8-bit Unsigned Integer], [],
  [`val`], [Digital state value (true = high, false = low)], [Boolean], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`AxisAlarmsData`],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`alarms`], [List of active alarm codes for this axis], [Vector of 16-bit Unsigned Ints], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`AxisSleepData`],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`t_tot`], [Total dwell sleep duration], [64-bit Float], [s],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`AxisSpdPrcnData`],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`prcn`], [Speed/acceleration profile limit percentage], [8-bit Unsigned Integer], [%],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],
)

#table(
  columns: 5,
  [Payload Structure], [Field], [Description], [Type], [Unit],

  table.cell(rowspan: 4)[`GroupData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code (See Appendix B)], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`GroupBoolData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`val`], [Boolean query result (e.g. motion done)], [Boolean], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 6)[`GroupMovePosData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`end_pos`], [Target position array (joint angles or Cartesian coordinates)], [Vector of 64-bit Floats], [deg or mm],
  [`coord_type`], [Coordinate system convention ("Joint" or "World")], [String], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 6)[`GroupMoveRelData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`rel_pos`], [Relative displacement step vector], [Vector of 64-bit Floats], [deg or mm],
  [`coord_type`], [Coordinate system convention ("Joint" or "World")], [String], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 7)[`GroupDigData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`axs_idx`], [Axis index within the group or cell], [Unsigned Integer], [],
  [`bit_off`], [Bit offset position], [8-bit Unsigned Integer], [],
  [`val`], [Digital state value], [Boolean], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 6)[`GroupBgnPosData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`coord_type`], [Coordinate system convention ("Joint" or "World")], [String], [],
  [`bgn_pos`], [Beginning position vector of the next pending trajectory move], [Vector of 64-bit Floats], [deg or mm],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 6)[`GroupCurrPosData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`joint_pos`], [Current joint positions of group axes], [Vector of 64-bit Floats], [deg],
  [`world_pos`], [Current Cartesian base/tool position $[x, y, z, R_z]$], [Vector of 64-bit Floats], [mm, deg],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`GroupAlarmsData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`alarms`], [List of active alarm codes across group], [Vector of 16-bit Unsigned Ints], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`GroupSleepData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`t_tot`], [Total dwell sleep duration], [64-bit Float], [s],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`GroupSpdPrcnData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`prcn`], [Speed profile percentage limit], [8-bit Unsigned Integer], [%],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],
)

#table(
  columns: 5,
  [Payload Structure], [Field], [Description], [Type], [Unit],

  table.cell(rowspan: 5)[`ConvSpdData`],
  [`cnv_idx`], [Conveyor index], [Unsigned Integer], [],
  [`cnv_spd`], [Linear conveyor belt travel speed], [64-bit Float], [mm/s],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`GroupConvData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`cnv_idx`], [Conveyor index], [Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 8)[`GroupConvPickupData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`cnv_idx`], [Conveyor index], [Unsigned Integer], [],
  [`prt_idx`], [Part index], [Unsigned Integer], [],
  [`label`], [Part label / orientation classifier], [String], [],
  [`drop_rz`], [Target orientation angle in group frame], [64-bit Float], [deg],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 7)[`GroupConvDropoffData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`cnv_idx`], [Conveyor index], [Unsigned Integer], [],
  [`prt_idx`], [Part index], [Unsigned Integer], [],
  [`drop_rz`], [Target orientation angle in group frame], [64-bit Float], [deg],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`ConvCamData`],
  [`cnv_idx`], [Conveyor index], [Unsigned Integer], [],
  [`cam_idx`], [Camera index], [Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 6)[`GroupConvCamData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`cnv_idx`], [Conveyor index], [Unsigned Integer], [],
  [`cam_idx`], [Camera index], [Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],
)

#table(
  columns: 5,
  [Payload Structure], [Field], [Description], [Type], [Unit],

  table.cell(rowspan: 5)[`GroupContData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 7)[`GroupContPickupData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`prt_idx`], [Part index], [Unsigned Integer], [],
  [`drop_rz`], [Target orientation angle], [64-bit Float], [deg],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 7)[`GroupContDropoffData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`prt_idx`], [Part index], [Unsigned Integer], [],
  [`drop_rz`], [Target orientation angle], [64-bit Float], [deg],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 10)[`GroupContPickupIdxData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`prt_idx`], [Part index], [Unsigned Integer], [],
  [`drop_rz`], [Target orientation angle], [64-bit Float], [deg],
  [`i_idx`], [Grid coordinate row index], [Unsigned Integer], [],
  [`j_idx`], [Grid coordinate column index], [Unsigned Integer], [],
  [`k_idx`], [Grid coordinate vertical layer index], [Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 4)[`ContData`],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`ContPartData`],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`prt_idx`], [Part index], [Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`ContBoolData`],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`val`], [Boolean state response (e.g. not empty)], [Boolean], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 6)[`ContPartBoolData`],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`prt_idx`], [Part index], [Unsigned Integer], [],
  [`val`], [Boolean state response (e.g. not full)], [Boolean], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`ContCamData`],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`cam_idx`], [Camera index], [Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 6)[`GroupContCamData`],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`cam_idx`], [Camera index], [Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],
)

#table(
  columns: 5,
  [Payload Structure], [Field], [Description], [Type], [Unit],

  table.cell(rowspan: 7)[`CoeU8Data`],
  [`slv_idx`], [Slave index], [Unsigned Integer], [],
  [`index`], [CoE CANopen object index], [16-bit Unsigned Integer], [],
  [`sub_index`], [CoE subindex], [8-bit Unsigned Integer], [],
  [`val`], [8-bit payload data value], [8-bit Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 7)[`CoeU16Data`],
  [`slv_idx`], [Slave index], [Unsigned Integer], [],
  [`index`], [CoE CANopen object index], [16-bit Unsigned Integer], [],
  [`sub_index`], [CoE subindex], [8-bit Unsigned Integer], [],
  [`val`], [16-bit payload data value], [16-bit Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 7)[`CoeU32Data`],
  [`slv_idx`], [Slave index], [Unsigned Integer], [],
  [`index`], [CoE CANopen object index], [16-bit Unsigned Integer], [],
  [`sub_index`], [CoE subindex], [8-bit Unsigned Integer], [],
  [`val`], [32-bit payload data value], [32-bit Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`Cia402OpModeData`],
  [`slv_idx`], [Slave index], [Unsigned Integer], [],
  [`op_mode`], [CiA 402 operation mode value (e.g. 8 = CSP)], [8-bit Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`CoeNumObjData`],
  [`slv_idx`], [Slave index], [Unsigned Integer], [],
  [`num_objects`], [Number of available CoE dictionary objects], [Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 11)[`CoeObjInfoData`],
  [`slv_idx`], [Slave index (input)], [Unsigned Integer], [],
  [`obj_idx`], [Object index inside dictionary (input)], [Unsigned Integer], [],
  [`sub_index`], [Subindex within object (input)], [8-bit Unsigned Integer], [],
  [`index`], [CANopen hexadecimal address (output)], [16-bit Unsigned Integer], [],
  [`base_data_type`], [Data type string description (output)], [String], [],
  [`name`], [Object description name (output)], [String], [],
  [`access`], [Access privileges ("RO" or "RW") (output)], [String], [],
  [`elements`], [Number of subindex elements (output)], [Unsigned Integer], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],

  table.cell(rowspan: 5)[`StatusData`],
  [`axes_status`], [Array of AxisStatus structs for all axes], [Vector of AxisStatus], [],
  [`groups_status`], [Array of GroupStatus structs for all groups], [Vector of GroupStatus], [],
  [`cmd_idx`], [Command tracking sequence index], [Unsigned Integer], [],
  [`rslt`], [Result code], [16-bit Unsigned Integer], [],
  [`done`], [Command completion status flag], [Boolean], [],
)

= Appendix B: Motion Result Error Codes
When commands fail, the backend returns non-zero `rslt` values matching the `MotnErr` enum in `motn_cmd.rs`. Active alarm codes generated during realtime motion correspond to `motn_err + 0x1000`.

#table(
  columns: 3,
  [Error Code], [Alarm Code], [Description], 
  [`0x0000`], [—], [Success],
  [`0x1001`], [`0x2001`], [Network error],
  [`0x1002`], [`0x2002`], [Invalid axis index],
  [`0x1003`], [`0x2003`], [Invalid group index],
  [`0x1004`], [`0x2004`], [Invalid conveyor index],
  [`0x1005`], [`0x2005`], [Invalid container index],
  [`0x1006`], [`0x2006`], [Invalid part index],
  [`0x1007`], [`0x2007`], [Invalid camera index],
  [`0x1008`], [`0x2008`], [Invalid digital IO bit offset],
  [`0x1009`], [`0x2009`], [Axis index not in group],
  [`0x100A`], [`0x200A`], [Motion commanded while not servoed on],
  [`0x100B`], [`0x200B`], [Joint position limits reached],
  [`0x100C`], [`0x200C`], [Joint velocity limits reached],
  [`0x100D`], [`0x200D`], [Joint torque limits reached],
  [`0x100E`], [`0x200E`], [World position limits reached],
  [`0x100F`], [`0x200F`], [World velocity limits reached],
  [`0x1010`], [`0x2010`], [World torque limits reached],
  [`0x1011`], [`0x2011`], [Small or zero length trajectory append dropped],
  [`0x1012`], [`0x2012`], [Servo off commanded while motion running],
  [`0x1013`], [`0x2013`], [Axis and group command traj attempting to move same axis],
  [`0x1014`], [`0x2014`], [Conveyor part not found],
  [`0x1015`], [`0x2015`], [Conveyor speed not initialized],
  [`0x1016`], [`0x2016`], [Conveyor speed exceeds group speed],
  [`0x1017`], [`0x2017`], [Conveyor intercept solution did not converge],
  [`0x1018`], [`0x2018`], [Conveyor vert traj failed, max x vel/acc exceeded],
  [`0x1019`], [`0x2019`], [Move append while an alarm present],
  [`0x101A`], [`0x201A`], [Move append while a velocity move is running],
  [`0x101B`], [`0x201B`], [Append joint traj to world traj with non-unique inv kin disallowed],
  [`0x101C`], [`0x201C`], [Quick stop append traj failed, quick stop already running],
  [`0x101D`], [`0x201D`], [Motion command mismatch],
  [`0x101E`], [`0x201E`], [Forward kinematics unreachable],
  [`0x101F`], [`0x201F`], [Inverse kinematics non-convergent],
  [`0x1020`], [`0x2020`], [Inverse kinematics unreachable],
  [`0x1021`], [`0x2021`], [Inverse kinematics singularity],
  [`0x1022`], [`0x2022`], [No end effector config available],
  [`0x1023`], [`0x2023`], [Container filled with one part type switched before full],
  [`0x1024`], [`0x2024`], [Dropoff with auto fill made while container already full],
  [`0x1025`], [`0x2025`], [Pickup with auto empty made while container already empty],
  [`0x1026`], [`0x2026`], [Container fill index invalid],
  [`0x1027`], [`0x2027`], [Speed percent cannot be zero],
  [`0x1028`], [`0x2028`], [Emergency stop pressed],
  [`0x1029`], [`0x2029`], [Motion axis internal fault occurred],
  [`0x102A`], [`0x202A`], [Calibration letter not found],
  [`0x102B`], [`0x202B`], [Camera ID provided in config file not found],
  [`0x102C`], [`0x202C`], [Camera fixed image path invalid or not found],
  [`0x102D`], [`0x202D`], [Controller reset required to complete command],
  [`0x1FFF`], [`0x2FFF`], [Unspecified motion error],
)

= Appendix C: EtherCAT Result Error Codes
Returned when low-level EtherCAT or CoE network operations fail, as defined in `ecat_cmd.rs`:

#table(
  columns: 2,
  [Error Code], [Description],
  [`0x0000`], [Success],
  [`0x0001`], [Version string length insufficient],
  [`0x0002`], [Invalid slave index],
  [`0x0003`], [Uninitialized slave index],
  [`0x0004`], [Uninitialized station address],
  [`0x0005`], [Working counter not incremented],
  [`0x0006`], [Frame receive timeout],
  [`0x0007`], [Frame command mismatch],
  [`0x0008`], [ESI file not found],
  [`0x0009`], [SM data category section not found in SSI],
  [`0x000A`], [Register response mismatch],
  [`0x000B`], [SSI maximum byte length exceeded],
  [`0x000C`], [Max retries reached while polling CoE SM1 response mailbox ready],
  [`0x000D`], [CoE mailbox emergency],
  [`0x000E`], [CoE mailbox abort code],
  [`0x000F`], [CiA operation mode maximum retries reached],
  [`0x0010`], [EtherCAT command mismatch],
  [`0x0011`], [CoE object unsupported],
  [`0x0FFF`], [Unspecified EtherCAT error],
)
