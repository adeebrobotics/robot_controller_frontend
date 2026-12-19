#set page(
  paper: "a4",
  margin: (left: 10mm, right: 10mm, top: 10mm, bottom: 10mm),
  numbering: "-1-",
  )

// #grid(
//   columns: (1fr),
//   align: (left),
//   image("Adeeb.png", width: 30%),
// )
// #align(
//   center,
//   text(20pt, rgb(21,76,140), weight:700)[
//   Adeeb Robotics Controller Documentation
// ])
#page(margin: 0pt, image(width: 100%, height: 100%, "cover_page.png"))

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
      //Replace empty cells with 'N/A'
     pad(it.inset)[_N/A_]
   } else {
     it
   }
 } 

#pagebreak()

#set heading(numbering: "1.")
#show outline.entry.where(
  level: 3
): set block()
  #outline(
  title: "Table of Content",
  indent: auto,
  )

#show link: it => underline(text(fill: blue)[#it])
// Display inline code in a small box
// that retains the correct baseline.
#show raw.where(block: false): box.with(
  fill: luma(240),
  inset: (x: 3pt, y: 0pt),
  outset: (y: 3pt),
  radius: 2pt,
)

// Display block code in a larger block
// with more padding.
#show raw.where(block: true): block.with(
  fill: luma(240),
  inset: 10pt,
  radius: 4pt,
)

#pagebreak()

Software Release Version: 0.0.15 \          
Last Updated: #datetime.today().display("[year]-[month padding:zero]-[day padding:zero]")

= Getting Started with Adeeb Robotics Controller

Thank you for using the Adeeb Robotics Controller software library.
To start using the library, open a command prompt or terminal and execute the following command:

```bash  
adeeb_robotics_controller <path_to_config_file>
```

The `config_files` folder contains example configuration files that you may use. For example:

```bash  
adeeb_robotics_controller config_file/delta_config.yml
```

Next, open a separate command prompt or terminal window and run the desired Python motion script: \

```bash 
python3 <path_to_python_script>
```

Example motion scripts are available in the `python_scripts` folder. You may use any of these scripts except `arc.py`, which is a helper module. For instance:

```bash
python3 pack_expo_demo.py
```

Please note that certain Python scripts are intended to be used with specific configuration files. For example:

1. `pack_expo_demo.py` and `autorun.py` should be used with `delta_config.yml` or `demo_stand_config.yml`.

2. `serial_dh_example.py` is intended to be used with `kuka_7_axis_config.yml`.

Configuration files define system settings, including the robot type and workspace layout, such as conveyor and container positions used for pick-and-place operations.

The Python scripts handle motion control and I/O operations.

Note that on Linux and MacOS, you need to use `sudo` access when running the controller.

= System Information
#table(
  
  columns: 4,

  [API Route], [Method], [Description], [Payload],

  [`/get_sw_release_version`], [GET], [Returns the current software release version], [String],
  [`/`], [GET], [Returns the API greeting], [ApiResponse],
  [`/verify_license`], [GET], [Returns whether the controller license is valid], [Boolean],
  [`/config/server`], [GET], [Returns the saved server address and port configuration], [ServerConfigResponse],
  [`/config/server`], [POST], [Persists the server address and port configuration], [ServerConfig],
  [`/get_config`], [GET], [Returns the active in-memory configuration in user units (degrees and mm), together with its active filename; does not load a file], [ConfigFileData],
  [`/read_config/<file_name>`], [GET], [Reads a named YAML configuration file in user units without activating it or changing the startup file path], [ConfigFileData; `file_name`: String],
  [`/load_config/<file_name>`], [POST], [Loads a named YAML configuration, converts it to internal units, replaces the active in-memory configuration, and updates the startup file path], [ConfigFileData; `file_name`: String],
  [`/get_config_files`], [GET], [Lists `.yml` and `.yaml` files in `config_files/`; does not load or activate a file], [Vec<String>],
  [`/save_config`], [POST], [Converts configuration from user units, replaces the active configuration, and writes YAML to the startup path when `file_name` is empty or to `config_files/<file_name>` otherwise; HTTP 200 has no response body], [ConfigSaveData],
  [`/get_python_scripts`], [GET], [Lists Python script filenames in `static/pymodules/`], [Vec<String>],
  [`/read_python_script/<file_name>`], [GET], [Returns the UTF-8 source of a named Python script; returns 404 if it cannot be read], [String; `file_name`: String],
  [`/save_python_script`], [POST], [Creates or overwrites a Python script in `static/pymodules/`], [`PythonScriptData { file_name, code }`],
  [`/reset`], [POST], [Controller server software reset], [N/A],
)

== Configuration
#table(
  columns: 4,
  [API Route], [Method], [Description], [Payload],

  [`/get_config`], [GET], [Returns the active configuration in user units and its active filename; does not load a file], [ConfigFileData],
  [`/read_config/<file_name>`], [GET], [Reads a named configuration without activating it or changing the startup path], [ConfigFileData],
  [`/load_config/<file_name>`], [POST], [Loads and activates the named configuration, converting user units to internal units and updating the startup path], [ConfigFileData],
  [`/get_config_files`], [GET], [Lists `.yml` and `.yaml` files in `config_files/`], [Vec<String>],
  [`/save_config`], [POST], [Replaces the active config and writes YAML to the startup path or named file; HTTP 200 has no body], [#link(<config_save_data>)[ConfigSaveData]],
)

= Network and Intialization
== Network Initialization
#table(
  columns: 4,
  [API Route], [Method], [Description], [Payload],

  [`/init_network`], [POST], [Initiates network initialization request], [#link(<ecat_cmd_data>)[EcatCmdData]],
  [`/init_network/<cmd_idx>`], [GET], [Checks network initialization response], [#link(<ecat_cmd_data>)[EcatCmdData]],
)

=== Axis Initialization
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Payload],
  
  [`/init_axes`], [POST], [Initiates axes initialization request], [#link(<motn_cmd_data>)[MotnCmdData]],
  [`/init_axes/<cmd_idx>`], [GET], [Checks axes initialization response], [#link(<motn_cmd_data>)[MotnCmdData]],
)

=== EtherCAT State Control
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Payload],
  
  [`/req_preop`], [POST], [Initiates pre-operational mode request], [#link(<ecat_cmd_data>)[EcatCmdData]],
  [`/req_preop/<cmd_idx>`], [GET], [Checks pre-operational mode response], [#link(<ecat_cmd_data>)[EcatCmdData]],
  
  [`/req_op`], [POST], [Initiates operational mode request], [#link(<ecat_cmd_data>)[EcatCmdData]],
  [`/req_op/<cmd_idx>`], [GET], [Checks operational mode response], [#link(<ecat_cmd_data>)[EcatCmdData]],
)

= Slave Management
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Payload],
  
  [`/get_number_of_slaves`], [POST], [Initiates slave count request], [#link(<num_slvs_data>)[NumSlvsData]],
  [`/get_number_of_slaves/<cmd_idx>`], [GET], [Checks slave count response], [#link(<num_slvs_data>)[NumSlvsData]],
  [`/get_number_of_coe_objects`], [POST], [Initiates request for the number of CoE objects on a slave], [#link(<num_coe_obj_data>)[NumCoeObjData]],
  [`/get_number_of_coe_objects/<cmd_idx>`], [GET], [Checks the CoE object count request response], [#link(<num_coe_obj_data>)[NumCoeObjData]],
  [`/get_coe_object_info`], [POST], [Initiates request for CoE object metadata], [#link(<coe_obj_info_data>)[CoeObjInfoData]],
  [`/get_coe_object_info/<cmd_idx>`], [GET], [Checks the CoE object metadata request response], [#link(<coe_obj_info_data>)[CoeObjInfoData]],
  [`/get_interfaces`], [POST], [Initiates request to enumerate network interfaces], [#link(<get_interfaces_data>)[GetInterfacesData]],
  [`/get_interfaces/<cmd_idx>`], [GET], [Checks the network interface request response], [#link(<get_interfaces_data>)[GetInterfacesData]],
)

#let spd-prcn-description = "move profile velocity, acceleration, and jerk, as % of max supported value"

= Motion Control
== Axis Control
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Payload],
  
  [`/axis_servo_on`], [POST], [Initiates servo on request], [#link(<axis_data>)[#link(<axis_data>)[AxisData]]],
  [`/axis_servo_on/<cmd_idx>`], [GET], [Checks servo on response], [#link(<axis_data>)[AxisData]],
  
  [`/axis_servo_off`], [POST], [Initiates servo off request], [#link(<axis_data>)[AxisData]],
  [`/axis_servo_off/<cmd_idx>`], [GET], [Checks servo off response], [#link(<axis_data>)[AxisData]],
  
  [`/axis_move_pos`], [POST], [Initiates absolute position movement request], [#link(<axis_move_pos_data>)[AxisMovePosData]],
  [`/axis_move_pos/<cmd_idx>`], [GET], [Checks absolute position movement response], [#link(<axis_move_pos_data>)[AxisMovePosData]],
  
  [`/axis_move_vel`], [POST], [Initiates velocity movement request], [#link(<axis_move_vel_data>)[AxisMoveVelData]],
  [`/axis_move_vel/<cmd_idx>`], [GET], [Checks velocity movement response], [#link(<axis_move_vel_data>)[AxisMoveVelData]],
  
  [`/axis_move_rel`], [POST], [Initiates relative position movement request], [#link(<axis_move_rel_data>)[AxisMoveRelData]],
  [`/axis_move_rel/<cmd_idx>`], [GET], [Checks relative position movement response], [#link(<axis_move_rel_data>)[AxisMoveRelData]],

  [`/axis_move_home`], [POST], [Initiates axis home movement request], [#link(<axis_data>)[AxisData]],
  [`/axis_move_home/<cmd_idx>`], [GET], [Checks axis home movement response], [#link(<axis_data>)[AxisData]],

  [`/axis_get_curr_pos`], [POST], [Initiates getting current position request], [#link(<axis_curr_pos_data>)[AxisCurrPosData]],
  [`/axis_get_curr_pos/<cmd_idx>`], [GET], [Checks getting current position response], [#link(<axis_curr_pos_data>)[AxisCurrPosData]],

  [`/axis_write_dig_out`], [POST], [Initiates append digital write command to the axis motion queue request], [#link(<axis_dig_data>)[AxisDigData]],
  [`/axis_write_dig_out/<cmd_idx>`], [GET], [Checks append digital write command to the axis motion queue responce], [#link(<axis_dig_data>)[AxisDigData]],

  [`/axis_read_dig_in`], [POST], [Initiates an immediate (not queued) digital read request], [#link(<axis_dig_data>)[AxisDigData]],
  [`/axis_read_dig_in/<cmd_idx>`], [GET], [Checks digital read response], [#link(<axis_dig_data>)[AxisDigData]],
  
  [`/axis_motion_done`], [POST], [Initiates axis motion done checking request], [#link(<axis_bool_data>)[AxisBoolData]],  
  [`/axis_motion_done/<cmd_idx>`], [GET], [Checks axis motion done checking response], [#link(<axis_bool_data>)[AxisBoolData]],
  
  [`/axis_quick_stop`], [POST], [Initiates axis quick stop request], [#link(<axis_data>)[AxisData]],  
  [`/axis_quick_stop/<cmd_idx>`], [GET], [Checks axis quick stop response], [#link(<axis_data>)[AxisData]],

  [`/axis_clear_alarms`], [POST], [Initiates axis clear alarms request], [#link(<axis_data>)[AxisData]],  
  [`/axis_clear_alarms/<cmd_idx>`], [GET], [Checks axis clear alarms response], [#link(<axis_data>)[AxisData]],

  [`/axis_get_alarms`], [POST], [Initiates getting axis alarms request], [#link(<axis_alarm_data>)[AxisAlarmsData]],  
  [`/axis_get_alarms/<cmd_idx>`], [GET], [Checks getting axis get alarms response], [#link(<axis_alarm_data>)[AxisAlarmsData]],

  [`/axis_zero`], [POST], [Initiates axis zero request, this alters the enco_offst entry in the config file, thus a server restart is required for it to take effect], [#link(<axis_data>)[AxisData]],  
  [`/axis_zero/<cmd_idx>`], [GET], [Checks axis zero response], [#link(<axis_data>)[AxisData]],

  [`/axis_sleep`], [POST], [Initiates axis sleep request, an axis sleep command is inserted into the motion que.], [#link(<axis_sleep_data>)[AxisSleepData]],  
  [`/axis_sleep/<cmd_idx>`], [GET], [Checks axis sleep response], [#link(<axis_sleep_data>)[AxisSleepData]],

  [`/axis_set_spd_prcn`], [POST], [Initiates axis set #spd-prcn-description request], [#link(<axis_spd_prcn_data>)[AxisSpdPrcnData]],  
  [`/axis_set_spd_prcn/<cmd_idx>`], [GET], [Checks axis set #spd-prcn-description response], [#link(<axis_spd_prcn_data>)[AxisSpdPrcnData]],

  [`/axis_get_spd_prcn`], [POST], [Initiates axis get #spd-prcn-description request], [#link(<axis_spd_prcn_data>)[AxisSpdPrcnData]],  
  [`/axis_get_spd_prcn/<cmd_idx>`], [GET], [Checks axis get #spd-prcn-description response], [#link(<axis_spd_prcn_data>)[AxisSpdPrcnData]],
)

== Group Control
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Payload],
  
  [`/group_servo_on`], [POST], [Initiates group servo on request], [#link(<group_data>)[GroupData]],
  [`/group_servo_on/<cmd_idx>`], [GET], [Checks group servo on response], [#link(<group_data>)[GroupData]],
  
  [`/group_servo_off`], [POST], [Initiates group servo off request], [#link(<group_data>)[GroupData]],
  [`/group_servo_off/<cmd_idx>`], [GET], [Checks group servo off response], [#link(<group_data>)[GroupData]],
  
  [`/group_move_pos`], [POST], [Initiates group absolute position movement request], [#link(<group_move_pos_data>)[GroupMovePosData]],
  [`/group_move_pos/<cmd_idx>`], [GET], [Checks group absolute position movement response], [#link(<group_move_pos_data>)[GroupMovePosData]],
  
  [`/group_move_rel`], [POST], [Initiates group relative position movement request], [#link(<group_move_rel_data>)[GroupMoveRelData]],
  [`/group_move_rel/<cmd_idx>`], [GET], [Checks group relative position movement response], [#link(<group_move_rel_data>)[GroupMoveRelData]],

  [`/group_move_home`], [POST], [Initiates group home movement request], [#link(<group_data>)[GroupData]],
  [`/group_move_home/<cmd_idx>`], [GET], [Checks group home movement response], [#link(<group_data>)[GroupData]],

  [`/group_end_eff_engage`], [POST], [Initiates group end effector engage request], [#link(<group_data>)[GroupData]],
  [`/group_end_eff_engage/<cmd_idx>`], [GET], [Checks group end effector engage response], [#link(<group_data>)[GroupData]],
  
  [`/group_end_eff_eject`], [POST], [Initiates group end effector eject request], [#link(<group_data>)[GroupData]],
  [`/group_end_eff_eject/<cmd_idx>`], [GET], [Checks group end effector eject response], [#link(<group_data>)[GroupData]],

  [`/group_end_eff_clear`], [POST], [Initiates group enffector clear request], [#link(<group_data>)[GroupData]],
  [`/group_end_eff_clear/<cmd_idx>`], [GET], [Checks group end effector clear response], [#link(<group_data>)[GroupData]],

  [`/group_get_bgn_pos`], [POST], [Intiates group get next motion queue begin position request], [#link(<group_bgn_pos_data>)[GroupBgnPosData]],
  [`/group_get_bgn_pos/<cmd_idx>`], [GET], [Checks group get next motion queue begin position response], [#link(<group_bgn_pos_data>)[GroupBgnPosData]],

  [`/group_get_curr_pos`], [POST], [Intiates group get current position request], [#link(<group_curr_pos_data>)[GroupCurrPosData]],
  [`/group_get_curr_pos/<cmd_idx>`], [GET], [Checks group get current position response], [#link(<group_curr_pos_data>)[GroupCurrPosData]],

  [`/group_write_dig_out`], [POST], [Initiates append digital write command to the group motion queue request], [#link(<group_dig_data>)[GroupDigData]],
  [`/group_write_dig_out/<cmd_idx>`], [GET], [Checks append digital write command to the group motion queue responce], [#link(<group_dig_data>)[GroupDigData]],

  [`/group_motion_done`], [POST], [Initiates group motion done checking request], [#link(<group_bool_data>)[GroupBoolData]],
  [`/group_motion_done/<cmd_idx>`], [GET], [Checks group motion done checking response], [#link(<group_bool_data>)[GroupBoolData]],

  [`/group_quick_stop`], [POST], [Intiates group quick stop request ], [#link(<group_data>)[GroupData]],
  [`/group_quick_stop/<cmd_idx>`], [GET], [Checks group quick stop response], [#link(<group_data>)[GroupData]],

  [`/group_clear_alarms`], [POST], [Intiates group clear alarms request], [#link(<group_data>)[GroupData]],
  [`/group_clear_alarms/<cmd_idx>`], [GET], [Checks group clear alarms response], [#link(<group_data>)[GroupData]],

  [`/group_get_alarms`], [POST], [Intiates group get alarms request], [#link(<group_alarms_data>)[GroupAlarmsData]],
  [`/group_get_alarms/<cmd_idx>`], [GET], [Checks group get alarms request response], [#link(<group_alarms_data>)[GroupAlarmsData]],

  [`/group_zero`], [POST], [Intiates group zero request], [#link(<group_data>)[GroupData]],
  [`/group_zero/<cmd_idx>`], [GET], [Checks group zero response], [#link(<group_data>)[GroupData]],

  [`/group_sleep`], [POST], [Intiates group sleep request], [#link(<group_sleep_data>)[GroupSleepData]],
  [`/group_sleep/<cmd_idx>`], [GET], [Checks group sleep response], [#link(<group_sleep_data>)[GroupSleepData]],

  [`/group_set_spd_prcn`], [POST], [Initiates group set #spd-prcn-description request], [#link(<group_spd_prcn_data>)[GroupSpdPrcnData]],
  [`/group_set_spd_prcn/<cmd_idx>`], [GET], [Checks group set #spd-prcn-description response], [#link(<group_spd_prcn_data>)[GroupSpdPrcnData]],

  [`/group_get_spd_prcn`], [POST], [Initiates group get #spd-prcn-description request], [#link(<group_spd_prcn_data>)[GroupSpdPrcnData]],
  [`/group_get_spd_prcn/<cmd_idx>`], [GET], [Checks group get #spd-prcn-description response], [#link(<group_spd_prcn_data>)[GroupSpdPrcnData]],
)

== Global Control
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Payload],
  [`/clear_alarms`], [POST], [Intiates clear all alarms request], [#link(<motn_cmd_data>)[MotnCmdData]],
  [`/clear_alarms/<cmd_idx>`], [GET], [Checks clear all alarms response], [#link(<motn_cmd_data>)[MotnCmdData]],

  [`/emergency_stop`], [POST], [Intiates emergency stop request], [#link(<motn_cmd_data>)[MotnCmdData]],
  [`/emergency_stop/<cmd_idx>`], [GET], [Checks emergency stop response], [#link(<motn_cmd_data>)[MotnCmdData]],
)

== Conveyor Operations
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Payload],

  [`/conv_set_spd`], [POST], [Initiates conveyor set speed request], [#link(<conv_spd_data>)[ConvSpdData]],
  [`/conv_set_spd/<cmd_idx>`], [GET], [Checks conveyor set speed response], [#link(<conv_spd_data>)[ConvSpdData]],

  [`/conv_get_spd`], [POST], [Initiates conveyor get speed request], [#link(<conv_spd_data>)[ConvSpdData]],
  [`/conv_get_spd/<cmd_idx>`], [GET], [Checks conveyor get speed response], [#link(<conv_spd_data>)[ConvSpdData]],

  [`/conv_calibrate_pos`], [POST], [Initiates conveyor calibrate position request], [#link(<conv_cam_data>)[ConvCamData]],
  [`/conv_calibrate_pos/<cmd_idx>`], [GET], [Checks conveyor calibrate position response], [#link(<conv_cam_data>)[ConvCamData]],

  [`/conv_cam_calibrate_pos`], [POST], [Initiates conveyor camera calibrate position request], [#link(<group_conv_cam_data>)[GroupConvCamData]],
  [`/conv_cam_calibrate_pos/<cmd_idx>`], [GET], [Checks conveyor camera calibrate position response], [#link(<group_conv_cam_data>)[GroupConvCamData]],
  
  [`/group_conv_intercept_pickup`], [POST], [Initiates conveyor intercept for pick-up request], [#link(<group_conv_pickup_data>)[GroupConvPickupData]],
  [`/group_conv_intercept_pickup/<cmd_idx>`], [GET], [Checks conveyor intercept for pick-up response], [#link(<group_conv_pickup_data>)[GroupConvPickupData]],

  [`/group_conv_intercept_dropoff`], [POST], [Initiates conveyor intercept for drop-off request], [#link(<group_conv_gropoff_data>)[GroupConvDropoffData]],
  [`/group_conv_intercept_dropoff/<cmd_idx>`], [GET], [Checks conveyor intercept for drop-off response], [#link(<group_conv_gropoff_data>)[GroupConvDropoffData]],
  
  [`/group_conv_descend`], [POST], [Initiates conveyor descend request], [#link(<group_conv_data>)[GroupConvData]],
  [`/group_conv_descend/<cmd_idx>`], [GET], [Checks conveyor descend response], [#link(<group_conv_data>)[GroupConvData]],
  
  [`/group_conv_track_pickup`], [POST], [Initiates tracking conveyor pick up request], [#link(<group_conv_data>)[GroupConvData]],
  [`/group_conv_track_pickup/<cmd_idx>`], [GET], [Checks tracking conveyor pick up response], [#link(<group_conv_data>)[GroupConvData]],

  [`/group_conv_track_dropoff`], [POST], [Initiates tracking conveyor drop-off request], [#link(<group_conv_data>)[GroupConvData]],
  [`/group_conv_track_dropoff/<cmd_idx>`], [GET], [Checks tracking conveyor drop-off response], [#link(<group_conv_data>)[GroupConvData]],

  [`/group_conv_ascend`], [POST], [Initiates conveyor ascend request], [#link(<group_conv_data>)[GroupConvData]],
  [`/group_conv_ascend/<cmd_idx>`], [GET], [Checks conveyor ascend response], [#link(<group_conv_data>)[GroupConvData]],

  [`/group_conv_pickup`], [POST], [Initiates group conveyor pickup request], [#link(<group_conv_pickup_data>)[GroupConvPickupData]],
  [`/group_conv_pickup/<cmd_idx>`], [GET], [Checks group conveyor pickup response], [#link(<group_conv_pickup_data>)[GroupConvPickupData]],

  [`/group_conv_dropoff`], [POST], [Initiates group conveyor drop-off request], [#link(<group_conv_gropoff_data>)[GroupConvDropoffData]],
  [`/group_conv_dropoff/<cmd_idx>`], [GET], [Checks group conveyor drop-off response], [#link(<group_conv_gropoff_data>)[GroupConvDropoffData]],
)

== Container Operations
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Payload],

  [`/cont_calibrate_pos`], [POST], [Initiates container calibrate position request], [#link(<cont_cam_data>)[ContCamData]],
  [`/cont_calibrate_pos/<cmd_idx>`], [GET], [Checks container calibrate position response], [#link(<cont_cam_data>)[ContCamData]],

  [`/cont_cam_calibrate_pos`], [POST], [Initiates container camera calibrate position request], [#link(<group_cont_cam_data>)[GroupContCamData]],
  [`/cont_cam_calibrate_pos/<cmd_idx>`], [GET], [Checks container camera calibrate position response], [#link(<group_cont_cam_data>)[GroupContCamData]],

  [`/group_cont_intercept_dropoff`], [POST], [Initiates container intercept at drop-off request], [#link(<group_cont_dropoff_data>)[GroupContDropoffData]],
  [`/group_cont_intercept_dropoff/<cmd_idx>`], [GET], [Checks container intercept at drop-off response], [#link(<group_cont_dropoff_data>)[GroupContDropoffData]],

  [`/group_cont_intercept_pickup`], [POST], [Initiates container intercept at pick-up request], [#link(<group_cont_pickup_data>)[GroupContPickupData]],
  [`/group_cont_intercept_pickup/<cmd_idx>`], [GET], [Checks container intercept at pick-up response], [#link(<group_cont_pickup_data>)[GroupContPickupData]],

  [`/group_cont_intercept_pickup_idx`], [POST], [Initiates group container intercept at part index request], [#link(<group_cont_pickup_idx_data>)[GroupContPickupIdxData]],
  [`/group_cont_intercept_pickup_idx/<cmd_idx>`], [GET], [Checks group container intercept at part index response], [#link(<group_cont_pickup_idx_data>)[GroupContPickupIdxData]],
  
  [`/group_cont_descend`], [POST], [Initiates container descend request], [#link(<group_cont_data>)[GroupContData]],
  [`/group_cont_descend/<cmd_idx>`], [GET], [Checks container descend response], [#link(<group_cont_data>)[GroupContData]],

  [`/group_cont_track_dropoff`], [POST], [Initiates tracking container drop-off request], [#link(<group_cont_data>)[GroupContData]],
  [`/group_cont_track_dropoff/<cmd_idx>`], [GET], [Checks tracking container drop-off response], [#link(<group_cont_data>)[GroupContData]],

  [`/group_cont_track_pickup`], [POST], [Initiates tracking container pick-up request], [#link(<group_cont_data>)[GroupContData]],
  [`/group_cont_track_pickup/<cmd_idx>`], [GET], [Checks tracking container pick-up response], [#link(<group_cont_data>)[GroupContData]],

  [`/group_cont_ascend`], [POST], [Initiates container ascend request], [#link(<group_cont_data>)[GroupContData]],
  [`/group_cont_ascend/<cmd_idx>`], [GET], [Checks container ascend response], [#link(<group_cont_data>)[GroupContData]],

  [`/group_cont_dropoff`], [POST], [Initiates container drop-off request], [#link(<group_cont_dropoff_data>)[GroupContDropoffData]],
  [`/group_cont_dropoff/<cmd_idx>`], [GET], [Checks container drop-off response], [#link(<group_cont_dropoff_data>)[GroupContDropoffData]],

  [`/group_cont_pickup`], [POST], [Initiates container pick-up request], [#link(<group_cont_pickup_data>)[GroupContPickupData]],
  [`/group_cont_pickup/<cmd_idx>`], [GET], [Checks container pick-up response], [#link(<group_cont_pickup_data>)[GroupContPickupData]],

  [`/group_cont_pickup_idx`], [POST], [Initiates group container pickup at part index request], [#link(<group_cont_pickup_idx_data>)[GroupContPickupIdxData]],
  [`/group_cont_pickup_idx/<cmd_idx>`], [GET], [Checks group container pickup at part index response], [#link(<group_cont_pickup_idx_data>)[GroupContPickupIdxData]],

  [`/cont_set_empty`], [POST], [Initiates container set internal part count to zero request], [#link(<cont_data>)[ContData]],
  [`/cont_set_empty/<cmd_idx>`], [GET], [Checks container set internal part count to zero response], [#link(<cont_data>)[ContData]],

  [`/cont_set_full`], [POST], [Initiates container set internal part count to full request], [#link(<cont_part_data>)[ContPartData]],
  [`/cont_set_full/<cmd_idx>`], [GET], [Checks container set internal part count to full response], [#link(<cont_part_data>)[ContPartData]],

  [`/cont_not_empty`], [POST], [Initiates container checking not empty request], [#link(<cont_bool_data>)[ContBoolData]],
  [`/cont_not_empty/<cmd_idx>`], [GET], [Checks container checking not empty response], [#link(<cont_bool_data>)[ContBoolData]],

  [`/cont_not_full`], [POST], [Initiates container checking not full request], [#link(<cont_part_bool_data>)[ContPartBoolData]],
  [`/cont_not_full/<cmd_idx>`], [GET], [Checks container checking not full response], [#link(<cont_part_bool_data>)[ContPartBoolData]],
)

= EtherCAT Commands
== CoE (CANopen over EtherCAT) Operations
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Payload],
  
  [`/coe_wr_u8`], [POST], [Initiates U8 write request], [#link(<coe_u8_data>)[CoeU8Data]],
  [`/coe_wr_u8/<cmd_idx>`], [GET], [Checks U8 write response], [#link(<coe_u8_data>)[CoeU8Data]],
  
  [`/coe_wr_u16`], [POST], [Initiates U16 write request], [#link(<coe_u16_data>)[CoeU16Data]],
  [`/coe_wr_u16/<cmd_idx>`], [GET], [Checks U16 write response], [#link(<coe_u16_data>)[CoeU16Data]],
 
  [`/coe_wr_u32`], [POST], [Initiates U32 write request], [#link(<coe_u32_data>)[CoeU32Data]],
  [`/coe_wr_u32/<cmd_idx>`], [GET], [Checks U32 write response], [#link(<coe_u32_data>)[CoeU32Data]],
  
  [`/coe_rd_u8`], [POST], [Initiates U8 read request], [#link(<coe_u8_data>)[CoeU8Data]],
  [`/coe_rd_u8/<cmd_idx>`], [GET], [Checks U8 read response], [#link(<coe_u8_data>)[CoeU8Data]],
  
  [`/coe_rd_u16`], [POST], [Initiates U16 read request], [#link(<coe_u16_data>)[CoeU16Data]],
  [`/coe_rd_u16/<cmd_idx>`], [GET], [Checks U16 read response], [#link(<coe_u16_data>)[CoeU16Data]],
  
  [`/coe_rd_u32`], [POST], [Initiates U32 read request], [#link(<coe_u32_data>)[CoeU32Data]],
  [`/coe_rd_u32/<cmd_idx>`], [GET], [Checks U32 read response], [#link(<coe_u32_data>)[CoeU32Data]],
  [`/get_coe_object_info_inst/<slv_idx>/<obj_idx>/<sub_index>`], [GET], [Reads CoE object metadata directly without asynchronous polling], [CoeObjInfoData],
)

== Immediate Telemetry Queries
#table(
  columns: 4,
  [API Route], [Method], [Description], [Payload],
  [`/axis_get_curr_pos_inst/<axs_idx>`], [GET], [Returns current axis position immediately], [AxisCurrPosData],
  [`/group_get_curr_pos_inst/<grp_idx>`], [GET], [Returns current joint and Cartesian group positions immediately], [GroupCurrPosData],
  [`/axis_get_alarms_inst/<axs_idx>`], [GET], [Returns active alarm codes for an axis immediately], [AxisAlarmsData],
  [`/group_get_alarms_inst/<grp_idx>`], [GET], [Returns active alarm codes for a group immediately], [GroupAlarmsData],
  [`/get_status_inst`], [GET], [Returns a composite status snapshot for all axes and groups], [StatusData],
)

== CIA402 Op mode Control
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Payload],
  
  [`/set_cia402_op_mode`], [POST], [Initiates CIA402 operation mode setting request], [#link(<cia402_op_mode_data>)[Cia402OpModeData]],
  [`/set_cia402_op_mode/<cmd_idx>`], [GET], [Checks CIA402 operation mode setting response], [#link(<cia402_op_mode_data>)[Cia402OpModeData]],
)

Note: All endpoints that have POST/GET pairs follow an asynchronous pattern where the operation is initiated with the POST endpoint and its completion can be checked with the GET endpoint.

//#pagebreak()
= Configuration File
== Ethernet
#table(
  columns: 3,
  [Field], [Type], [Description],
  [interface_name], [String], [Ethernet interface name],
  [prioritize_usr_space_eth_drv], [Boolean], [If true, prioritize obtaining slave configuration from ESI file; otherwise use slave EEPROM SSI data],
)

== EtherCAT
#table(
  columns: 4,
  [Field], [Type], [Description], [Unit],
  [esi_file_path], [String], [ESI file path], [],
  [prioritize_esi_config], [Boolean], [If true, prioritize obtaining slave configuration from ESI file; otherwise use slave EEPROM SSI data], [],
  [cycle_time], [32-bit unsigned integer], [EtherCAT cycle time, only multiples of 250us is supported], [[us]],
  [shift_time], [32-bit unsigned integer], [DC master frame send to sync0 offset], [% of cycle_time],
  [rx_frame_timeout], [32-bit unsigned integer], [Receive frame timeout, only supported on Linux and MacOS], [[us]],
)

== Move Parameters
#table(
  columns: 4,
  [Name], [Field], [Type], [Unit],

  table.cell(rowspan: 2)[move_params],
  [rotational], [#link(<move_profile>)[MoveProfile]], [deg],
  [linear],     [#link(<move_profile>)[MoveProfile]], [mm],
)

=== Move Profile<move_profile>
#table(
  columns: 4,
  [Name], [Fields], [Type], [Unit],

  table.cell(rowspan: 4)[move_profile], 
  [max_vel], [64-bit float], [[unit/s]],
  [max_acc], [64-bit float], [[unit/s^2]],
  [max_dec], [64-bit float], [[unit/s^2]],
  [max_jrk], [64-bit float], [[unit/s^3]],
)

== Axis
#table(
  columns: 4,
  [Field], [Type], [Description], [Unit],
  [enco_offst], [32-bit integer], [Encoder offset], [[Encoder tics]],
  [gear_ratio], [64-bit float], [Gear Ratio], [],
  [slv_idx], [Unsigned integer], [Slave index: zero indexed position of axis within the network], [],
  [min_pos], [64-bit float], [Minimum angular position of the rotational motor], [[deg]],
  [max_pos], [64-bit float], [Maximum angular position of the rotational motor], [[deg]],
)

== Group
#table(
  columns: 4,
  [Field], [Type], [Description], [Units],
  
  [axs_idx_vec], [Vector of unsigned integers of length 4], [Axes indices], [],
  [pos], [Vector of 64-bit floating points of length 6], [robot frame position relative to world frame, rot convension: alpha beta gamma: x-y′-z″ (intrinsic rotations) or z-y-x (extrinsic rotations)], [[mm, mm, mm, deg, deg, deg]],
  [#link(<world_limit_type_enum>)[world_limits_type]], [WorldLimitType], [#link(<world_limit_type_enum>)[World Limit Enum]],   [],
  [#link(<group_type_enum>)[group_type]],              [GroupType],      [#link(<group_type_enum>)[Group Type Enum]],          [],
  [#link(<end_eff>)[end_eff]],                         [EndEffConfig],   [End effector type and digital output configuration], [],
  [#link(<world_type_enum>)[world_type]],              [WorldType],      [#link(<world_type_enum>)[World Type Enum]],          [],
)

=== World Limit Type Enum<world_limit_type_enum>
#table(
  columns: 4,
  [Value], [Fields], [Type], [Unit],

  table.cell(rowspan: 3)[CylindricalZ], [z_min],    [64-bit floating point], [[mm]],
                                        [z_max],    [64-bit floating point], [[mm]],
                                        [r_xy_max], [64-bit floating point], [[mm]],
)

=== Group Type Enum<group_type_enum>  
#table(
  columns: 4,
  [Value], [Fields], [Type], [Unit],
  
  table.cell(rowspan: 12)[Delta],   [base_radius],          [64-bit floating point],              [[mm]],
                                    [base_offset],          [64-bit floating point],              [[mm]],
                                    [upper_arm_length],     [64-bit floating point],              [[mm]],
                                    [lower_arm_length],     [64-bit floating point],              [[mm]],
                                    [platform_offset],      [64-bit floating point],              [[mm]],
                                    [platform_radius],      [64-bit floating point],              [[mm]],
                                    [motor_angles],         [64-bit floating vector of length 3], [[deg]],
                                    [upper_arm_mass],       [64-bit floating point],              [[kg]],
                                    [lower_arm_mass],       [64-bit floating point],              [[kg]],
                                    [lower_plate_mass],     [64-bit floating point],              [[kg]],
                                    [upper_arm_cm_radius],  [64-bit floating point],              [[mm]],
                                    [upper_arm_cm_inertia], [64-bit floating point],              [[Kg.mm^2]],
  
  table.cell(rowspan: 5)[SerialDH], [theta],                [Vector of size DOF],                 [[deg]],
                                    [a],                    [Vector of size DOF],                 [[deg]],
                                    [d],                    [Vector of size DOF],                 [[deg]],
                                    [alpha],                [Vector of size DOF],                 [[deg]],
                                    [joint_type],           [Vector of size DOF],                 [JointType],

  [Gantry], [], [], [],
)

=== End Effector<end_eff>
#table(
  columns: 3,
  [Name], [Fields], [Data Type],
  
  table.cell(rowspan: 3)[end_eff], [type],   [#link(<end_eff_type_enum>)[EndEffType]],
                                   [engage], [#link(<dig_signal>)[DigSignal]],
                                   [eject],  [#link(<dig_signal>)[DigSignal]],
)

==== End Eff Type Enum<end_eff_type_enum>
#table(
  columns: 2,
  [Data Type], [Value],

  table.cell(rowspan: 2)[EndEffType], [Suction],
                                      [Gripper],
)

==== Dig Signal<dig_signal>
#table(
  columns: 4,
  [Name], [Fields], [Data Type], [Unit],

  table.cell(rowspan: 3)[DigSignal], [axs_idx], [Unsigned Integer],       [],
                                     [bit_off], [8-bit unsigned integer], [[bits]],
                                     [delay],   [64-bit floating point],  [[s]],
)

=== World Type Enum<world_type_enum>
#table(
  columns: 2,
  [Data Type], [Value],

  table.cell(rowspan: 3)[WorldType], [XYZ],
                                     [XYZRz],
                                     [XYZRxyz],
)

== Camera
#table(
  columns: 4,
  [Field], [Type], [Description], [Unit],
  [id],            [String],                        [camera id in the form of `<vendor>-<serial number>`], [],
  [exposure_time], [64-bit floating point],         [camera exposure time], [[us]],
  [pixel_size],    [64-bit floating point],         [camera pixel size],    [[um]],
  [focal_length],  [64-bit floating point],         [lens focal length],    [[mm]],
  [pos],           [64-bit float vector of size 6], [camera frame position relative to world frame, rot convension: alpha beta gamma: x-y′-z″ (intrinsic rotations) or z-y-x (extrinsic rotations)], [[mm, mm, mm, deg, deg, deg]],
)

== Conveyor
#table(
  columns: 4,
  [Field], [Type], [Description], [Unit],
  [width],       [64-bit floating point],         [conveyor width], [[mm]],
  [length],      [64-bit floating point],         [conveyor length], [[mm]],
  [cam_idx_vec], [vector of unsigned integers],   [cameras used for tracking objects on this conveyor], [],
  [pos],         [64-bit float vector of size 6], [conveyor frame position relative to world frame, rot convension: alpha beta gamma: x-y′-z″ (intrinsic rotations) or z-y-x (extrinsic rotations)], [[mm, mm, mm, deg, deg, deg]],
  [descend_dist], [64-bit floating point],        [descend/ascend distance in z direction in the conv frame during pickup], [[mm]],
)

== Container
#table(
  columns: 4,
  [Field], [Type], [Description], [Unit],
  [width],        [64-bit floating point],         [container width],  [[mm]],
  [length],       [64-bit floating point],         [container length], [[mm]],
  [height],       [64-bit floating point],         [container height], [[mm]],
  [width_space],  [64-bit floating point],         [space along container width between parts during part dropoff], [[mm]],
  [length_space], [64-bit floating point],         [space along container length between parts during part dropoff], [[mm]],
  [cam_idx_vec],  [vector of unsigned integers],   [cameras used for calibrating the position of this container], [],
  [pos],          [64-bit float vector of size 6], [container frame position relative to world frame, rot convension: alpha beta gamma: x-y′-z″ (intrinsic rotations) or z-y-x (extrinsic rotations)], [[mm, mm, mm, deg, deg, deg]],
  [descend_dist], [64-bit floating point],         [descend/ascend distance in z direction in the conv frame during pickup], [[mm]],
)

== Part
#table(
  columns: 4,
  [Field], [Type], [Description], [Unit],
  [width],            [64-bit floating point], [width of the part],  [[mm]],
  [length],           [64-bit floating point], [length of the part], [[mm]],
  [height],           [64-bit floating point], [height of the part], [[mm]],
  [mass],             [64-bit floating point], [mass of the part],   [[kg]],
  [inertia_zz],       [64-bit floating point], [inertia about the center of mass in the z direction], [[Kg.mm^2]],
  [label],            [String],                [string, either "", "alphabetic", "alphanumeric", or "text", used to detect if 180 degree rotation is needed or not], [],
  [max_linear_error], [64-bit floating point], [percentage of acceptable error in width or length when identifying parts], [],
)

== Cycle
#table(
  columns: 4,
  [Field], [Type], [Description], [Unit],
  [grp_idx],            [Unsigned Integer],                   [Group index], [],
  [cnv_idx],            [Unsigned Integer],                   [Conveyor index], [],
  [cnt_idx],            [Unsigned Integer],                   [Container index], [],
  [prt_idx],            [Unsigned Integer],                   [Part index], [],
  [prcn],               [8-bit unsigned integer],             [Motion speed, max value is 255], [% max speed],
  [cnv_pickup_timeout], [64-bit floating point],              [How long a conveyor intercept or pickup call keeps attempting to find a part using the camera], [[s]],
  [cnv_spd],            [64-bit floating point],              [Conveyor speed], [[mm/s]],
  [cycle_type],         [#link(<cycle_type_enum>)[CyleType]], [Conveyor to container or container to conveyor], [],
  [start_signal],       [#link(<dig_signal>)[DigSignal]],     [Digital input signal for cycle to start], [],
  [done_signal],        [#link(<dig_signal>)[DigSignal]],     [Digital output signal when cycle is done], [],
)

=== CyleType Enum<cycle_type_enum>
#table(
  columns: 3,
  [Data Type], [Value], [Description],

  table.cell(rowspan: 3)[CyleType], [CnvToCnt], [Conveyor to container],
                                    [CntToCnv], [Container to conveyor],
)

= Diagram Quantities
#grid(
  columns: (auto,auto),
  rows:(auto,auto),
  align: (right),

  table(
  columns: (auto,auto),

  [Symbol], [Description],
  table.cell(inset: 10pt)[\u{03C6}#sub[i]], [Motor Angle],
  table.cell(inset: 10pt)[\u{03B8}#sub[i]], [Joint Angle],
  table.cell(inset: 10pt)[r#sub[b]], [Base Radius],
  table.cell(inset: 10pt)[O#sub[b]], [Base Offset],
  table.cell(inset: 10pt)[l#sub[b]], [Base Leg Length],
  table.cell(inset: 10pt)[l#sub[p]], [Platform Leg Length],
  table.cell(inset: 10pt)[O#sub[p]], [Platform Offset],
  table.cell(inset: 10pt)[r#sub[p]], [Platform Radius],
),
image("delta_diagram.png", width: 70%),
)
= Workspace Coordinate System Defines
#grid(
  columns: (1fr),
  align: (center),
  image("ARC workspace coord system defines.png", width: 80%),
)
//== Adeeb Robotics User Interface

#let mtn-cmd-idx-rslt-done-fields = (
  [`cmd_idx`], [Unique command index], [64-bit Unsigned Integer], [],
  [`rslt`], [#emph[See #link(<motn_rslt_error_codes>)[Appendix B]: Motion result error codes.]], [16-bit Unsigned Integer], [],
  [`done`], [Request response], [Boolean], [],
)

#let ecat-cmd-idx-rslt-done-fields = (
  [`cmd_idx`], [Unique command index], [64-bit Unsigned Integer], [],
  [`rslt`], [#emph[See #link(<ecat_rslt_error_codes>)[Appendix C]: ECAT result error codes.]], [16-bit Unsigned Integer], [],
  [`done`], [Request response], [Boolean], [],
)

= Appendix A: Payload Details

== Config Save Payload Details
#table(
  columns: 5,
  
  [Payload], [Fields], [Description], [Types], [Units],

  table.cell(rowspan: 2)[ConfigSaveData<config_save_data>],
  [`config`], [Configuration], [Config], [],
  [`file_name`], [Config file name], [String], [],
)

== Number of Slaves Payload Details
#table(
  columns: 5,
  [Payload], [Fields], [Description], [Types], [Units],

  table.cell(rowspan: 4)[NumSlvsData<num_slvs_data>],
  [`num_slaves`], [Number of slaves], [Unsigned Integer], [],
  ..ecat-cmd-idx-rslt-done-fields,
)

== Axis Payload Details
#table(
  columns: 5,
   [Payload], [Fields], [Description], [Types], [Units],

  table.cell(rowspan: 4)[AxisData<axis_data>],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[AxisCurrPosData<axis_curr_pos_data>],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`curr_pos`], [Current position], [64-bit floating point], [[mm] or [deg]],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[AxisMovePosData<axis_move_pos_data>],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`end_pos`], [End position], [64-bit Floating Point], [[mm] or [deg]],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[AxisMoveVelData<axis_move_vel_data>],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`end_vel`], [End velocity], [64-bit Floating Point], [[mm/s] or [deg/s]],
  ..mtn-cmd-idx-rslt-done-fields,
  
  table.cell(rowspan: 5)[AxisMoveRelData<axis_move_rel_data>],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`rel_pos`], [Relative position], [64-bit Floating Point], [[mm] or [deg]],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 6)[AxisDigData<axis_dig_data>],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`bit_off`], [Bit Offset], [8-bit Unsigned Integer], [[Bits]],
  [`val`], [Value], [Boolean], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[AxisBoolData<axis_bool_data>],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`val`], [Value], [Boolean], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[AxisAlarmsData<axis_alarm_data>],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`alarms`], [#emph[See #link(<motn_alarm_codes>)[Appendix D]: Motion alarm codes.]], [Vector of 16-bit Unsigned Integers], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[AxisSleepData<axis_sleep_data>],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`t_tot`], [Total time], [64-bit float], [[s]],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[AxisSpdPrcnData<axis_spd_prcn_data>],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`prcn`], [Motion speed, max value is 255], [8-bit Unsigned Integer], [% max speed],
  ..mtn-cmd-idx-rslt-done-fields,
)
== Group Payload Details
#table(
  columns: 5,
  
  [Payload], [Fields], [Description], [Types], [Units],
  
  table.cell(rowspan: 4)[GroupData<group_data>],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 6)[GroupMovePosData<group_move_pos_data>],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`end_pos`], [End position], [64-bit Floating Vector], [[mm] or [deg]],
  [`coord_type`], [Coordinate type: "Joint or World"], [String], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 6)[GroupMoveRelData<group_move_rel_data>],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`rel_pos`], [Relative position], [64-bit Floating Vector], [[mm] or [deg]],
  [`coord_type`], [Coordinate type: "Joint or World"], [String], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 7)[GroupDigData<group_dig_data>],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`axs_idx`], [Axis index], [Unsigned Integer], [],
  [`bit_off`], [Bit offset], [8-bit Unsigned Integer], [[Bits]],
  [`val`], [value], [Boolean], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[GroupBoolData<group_bool_data>],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`val`], [Value], [Boolean], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 6)[GroupBgnPosData<group_bgn_pos_data>],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`coord_type`], [Coordinate type: "Joint or World"], [String], [],
  [`bgn_pos`], [Begin position], [64-bit Floating Vector], [[mm] or [deg]],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 6)[GroupCurrPosData<group_curr_pos_data>],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`joint_pos`], [Joint position], [64-bit Floating Vector], [[mm] or [deg]],
  [`world_pos`], [World position], [64-bit Floating Vector], [[mm] or [deg]],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[GroupAlarmsData<group_alarms_data>],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`alarms`], [#emph[See #link(<motn_alarm_codes>)[Appendix D]: Motion alarm codes.]], [Vector of 16-bit Unsigned Integers], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[GroupSleepData<group_sleep_data>],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`t_tot`], [Total time], [64-bit Floating Vector], [[s]],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[GroupSpdPrcnData<group_spd_prcn_data>],
  [`grp_idx`], [Group index], [Unsigned Integer], [],
  [`prcn`], [Motion speed, max value is 255], [8-bit Unsigned Integer], [% max speed],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 3)[MotnCmdData<motn_cmd_data>],
  ..mtn-cmd-idx-rslt-done-fields,

)

== Conveyor Payload Details
#table(
  columns: 5,
  
  [Payload], [Fields], [Description], [Types], [Units],

  table.cell(rowspan: 5)[ConvSpdData<conv_spd_data>],
  [`cnv_idx`], [Conveyor index], [Unsigned Integer], [],
  [`cnv_spd`], [Conveyor speed], [64-bit floating point], [[mm/s]],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[ConvCamData<conv_cam_data>],
  [`cnv_idx`], [Conveyor index], [Unsigned Integer], [],
  [`cam_idx`], [Camera index],   [Unsigned Integer], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 6)[GroupConvCamData<group_conv_cam_data>],
  [`grp_idx`], [Group index],    [Unsigned Integer], [],
  [`cnv_idx`], [Conveyor index], [Unsigned Integer], [],
  [`cam_idx`], [Camera index],   [Unsigned Integer], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[GroupConvData<group_conv_data>],
  [`grp_idx`], [Group index],    [Unsigned Integer], [],
  [`cnv_idx`], [Conveyor index], [Unsigned Integer], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 8)[GroupConvPickupData<group_conv_pickup_data>],
  [`grp_idx`], [Group index],    [Unsigned Integer], [],
  [`cnv_idx`], [Conveyor index], [Unsigned Integer], [],
  [`prt_idx`], [Part index],     [Unsigned Integer], [],
  [`label`], [Label], [String], [],
  [`drop_rz`], [Rz drop position in group frame, only applicable to groups with #link(<world_type_enum>)[XYZRz] world type, also ignored on #link(<end_eff_type_enum>)[Gripper] end eff types, because gripper position has to match part orientation], [64-bit Floating Point], [[deg]],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 7)[GroupConvDropoffData<group_conv_gropoff_data>],
  [`grp_idx`], [Group index],    [Unsigned Integer], [],
  [`cnv_idx`], [Conveyor index], [Unsigned Integer], [],
  [`prt_idx`], [Part index],     [Unsigned Integer], [],
  [`drop_rz`], [Rz drop position in group frame, only applicable to groups with #link(<world_type_enum>)[XYZRz] world type, also ignored on #link(<end_eff_type_enum>)[Suction] end eff types, because drop of position is influenced by the prior pickup position], [64-bit Floating Point], [[deg]],
  ..mtn-cmd-idx-rslt-done-fields,
)

== Container Payload Details
#table(
  columns: 5,
  
  [Payload], [Fields], [Description], [Types], [Units],
  
  table.cell(rowspan: 5)[ContCamData<cont_cam_data>],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`cam_idx`], [Camera index],    [Unsigned Integer], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 6)[GroupContCamData<group_cont_cam_data>],
  [`grp_idx`], [Group index],     [Unsigned Integer], [],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`cam_idx`], [Camera index],    [Unsigned Integer], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 7)[GroupContDropoffData<group_cont_dropoff_data>],
  [`grp_idx`], [Group index],     [Unsigned Integer], [],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`prt_idx`], [Part index],      [Unsigned Integer], [],
  [`drop_rz`], [Rz drop position in group frame, only applicable to groups with #link(<world_type_enum>)[XYZRz] world type, also ignored on #link(<end_eff_type_enum>)[Suction] end eff types, because drop of position is influenced by the prior pickup position], [64-bit Floating Point], [[deg]],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 7)[GroupContPickupData<group_cont_pickup_data>],
  [`grp_idx`], [Group index],     [Unsigned Integer], [],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`prt_idx`], [Part index],      [Unsigned Integer], [],
  [`drop_rz`], [Rz drop position in group frame, only applicable to groups with #link(<world_type_enum>)[XYZRz] world type, also ignored on #link(<end_eff_type_enum>)[Gripper] end eff types, because gripper position has to match part orientation], [64-bit Floating Point], [[deg]],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 10)[GroupContPickupIdxData<group_cont_pickup_idx_data>],
  [`grp_idx`], [Group index],     [Unsigned Integer], [],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`prt_idx`], [Part index],      [Unsigned Integer], [],
  [`drop_rz`], [Rz drop position in group frame, only applicable to groups with #link(<world_type_enum>)[XYZRz] world type, also ignored on #link(<end_eff_type_enum>)[Gripper] end eff types, because gripper position has to match part orientation], [64-bit Floating Point], [[deg]],
  [`i_idx`], [Container position index along the x axis], [Unsigned Integer], [],
  [`j_idx`], [Container position index along the y axis], [Unsigned Integer], [],
  [`k_idx`], [Container position index along the z axis], [Unsigned Integer], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[GroupContData<group_cont_data>],
  [`grp_idx`], [Group index],     [Unsigned Integer], [],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 4)[ContData<cont_data>],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[ContPartData<cont_part_data>],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`prt_idx`], [Part index],      [Unsigned Integer ], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 5)[ContBoolData<cont_bool_data>],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`val`], [], [Boolean], [],
  ..mtn-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 6)[ContPartBoolData<cont_part_bool_data>],
  [`cnt_idx`], [Container index], [Unsigned Integer], [],
  [`prt_idx`], [Part index], [Unsigned Integer], [],
  [`val`], [], [Boolean], [],
  ..mtn-cmd-idx-rslt-done-fields,
)

== EtherCAT Command Payload Details
=== EtherCAT Command Payload Details
#table(
  columns: 5,
  
  [Payload], [Fields], [Description], [Types], [Units],

  table.cell(rowspan: 3)[EcatCmdData<ecat_cmd_data>],
  ..ecat-cmd-idx-rslt-done-fields,
)
=== CoE Payload Details
#table(
  columns: 5,
  
  [Payload], [Fields], [Description], [Types], [Units],

  table.cell(rowspan: 7)[CoeU8Data<coe_u8_data>],
  [`slv_idx`],   [Slave index],              [Unsigned Integer], [],
  [`index`],     [CoE index value],          [16-bit Unsigned Integer], [],
  [`sub_index`], [CoE sub-index value],      [8-bit Unsigned Integer], [],
  [`val`], [Read or write CoE object value], [8-bit Unsigned Integer], [],
  ..ecat-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 7)[CoeU16Data<coe_u16_data>],
  [`slv_idx`], [Slave index], [Unsigned Integer], [],
  [`index`], [CoE index value], [16-bit Unsigned Integer], [],
  [`sub_index`], [CoE sub-index value], [8-bit Unsigned Integer], [],
  [`val`], [Read or write CoE object value], [16-bit Unsigned Integer], [],
  ..ecat-cmd-idx-rslt-done-fields,

  table.cell(rowspan: 7)[CoeU32Data<coe_u32_data>],
  [`slv_idx`], [Slave index], [Unsigned Integer], [],
  [`index`], [CoE index value], [16-bit Unsigned Integer], [],
  [`sub_index`], [CoE sub-index value], [8-bit Unsigned Integer], [],
  [`val`], [Read or write CoE object value], [32-bit Unsigned Integer], [],
  ..ecat-cmd-idx-rslt-done-fields,
)
=== Cia402 Op mode Payload Details
#table(
  columns: 5,
  
  [Payload], [Fields], [Description], [Types], [Units],

  table.cell(rowspan: 5)[Cia402OpModeData<cia402_op_mode_data>],
  [`slv_idx`], [Slave index], [Unsigned Integer], [],
  [`op_mode`], [Cia402 mode of operation], [8-bit Unsigned Integer], [],
  ..ecat-cmd-idx-rslt-done-fields,
)
= Appendix B: Motion result error codes<motn_rslt_error_codes>
#table(
  columns: 2,
  [Value], [Description], 
  [0x0000], [Success],
  [0x1001], [Initialization axes network error],
  [0x1002], [Invalid axis index],
  [0x1003], [Invalid group index],
  [0x1004], [Invalid conveyor index],
  [0x1005], [Invalid container index],
  [0x1006], [Invalid part index],
  [0x1007], [Invalid camera index],
  [0x1008], [Invalid digital io bit offset],
  [0x1009], [Axis index not in group],
  [0x100A], [Motion commanded while not servoed on],
  [0x100B], [Joint position limits reached],
  [0x100C], [Joint velocity limits reached],
  [0x100D], [Joint torque limits reached],
  [0x100E], [World position limits reached],
  [0x100F], [World velocity limits reached],
  [0x1010], [World torque limits reached],
  [0x1011], [Small or zero length trajectory append dropped],
  [0x1012], [Servo off commanded while motion running],
  [0x1013], [Axis and group command traj attempting to move the same axis],
  [0x1014], [Conveyor part not found],
  [0x1015], [Conveyor speed not set],
  [0x1016], [Conveyor speed exceeds group speed, it is not possible for the robot to catch up with or to track the conveyor],
  [0x1017], [Conveyor intercept solution did not converge, often due to conveyor running too fast relative to the robot],
  [0x1018], [Conveyor vert traj failed, max x vel/acc required during move exceeded],
  [0x1019], [Move append while an alarm present],
  [0x101A], [Move append while a vel move is running],
  [0x101B], [Move append joint traj to a world trajectory on a group that has non unique inv kin solution, is not allowed],
  [0x101C], [Quick stop append traj failed, quick stop already running],
  [0x101D], [Motion command mismatch],
  [0x101E], [Forward kinematics unreachable],
  [0x101F], [Inverse kinematics non convergent],
  [0x1020], [Inverse kinematics unreachable],
  [0x1021], [Inverse kinematics singularity],
  [0x1022], [No end effector config available],
  [0x1023], [Container was being filled by parts of one type, and then switched to another part type before getting full],
  [0x1024], [A dropoff with auto fill was made while the container is already full],
  [0x1025], [A pickup  with auto empty was made while the container is already empty],
  [0x1026], [Container fill index invalid],
  [0x1027], [Speed percent can't be zero],
  [0x1028], [Emergency stop pressed],
  [0x1029], [Moion axis internal fault occured],
  [0x102A], [Calibration letter not found],
  [0x102B], [Camera Id provided in the config file not found],
  [0x102C], [Camera fixed image path provided in the config file invalid or not found],
  [0x102D], [Command needs to be rerun after controller server reset],
  [0x1FFF], [Unspecified motion error],
)
= Appendix C: ECAT result error codes<ecat_rslt_error_codes>
#table(
  columns: 2,
  [Value], [Description],
  [0x0000], [Success],
  [0x0001], [Version string length insufficient],
  [0x0002], [Invalid slave index],
  [0x0003], [Uninitialized slave index],
  [0x0004], [Uninitialized station address],
  [0x0005], [Working counter not incremental],
  [0x0006], [Frame receive time out],
  [0x0007], [Frame command mismatch],
  [0x0008], [ESI file not found],
  [0x0009], [SM data cat section not found in SSI],
  [0x000A], [Register response mismatch],
  [0x000B], [SSI maximum byte length reached],
  [0x000C], [Max retries reached, while polling coe sm1 response mbox ready status],
  [0x000D], [CoE mbox emergency],
  [0x000E], [CoE mbox abort code],
  [0x000F], [Cia operational mode maximum retries reached],
  [0x0010], [Ecat command mismatch],
  [0x0011], [CoE object unsupported],
  [0x0FFF], [Unspecified ethercat error],
)

= Appendix D: Motion alarm codes<motn_alarm_codes>
Alarms should normally not occur. If they do occure, they are typically because serial DH chain inverse kinematics either encountered an error 
or the robot joint pos/vel limits were reached during motion. When an alarm occures, a quick stop motion command is automatically generated, in 
order to safely stop all motion. Additionally, no motion or io commands may be done before an alarm clear command is made. Note that 
alarm clear commands clear all queued motion and io commands. Any of the error codes in appendix B, my correspond to an alarm. Alarm codes equal 
0x1000 plus the value of the corresponding error code. For example, if joint velocity limits are reached, while a 7 axis robotic arm is running 
motion, motion will stop, and an alarm code 0x200B will be generated. Note that axis and group alarms are treated entirely separately. For example,
an axis will not necessarily have an alarm, even if it belongs to a group of axes and that group does have an alarm.
