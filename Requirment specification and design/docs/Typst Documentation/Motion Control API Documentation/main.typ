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
  Motion Controller API Documentation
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
Version: 1.3.0 \          
Last Updated: 2025-03-01

== System Information

#table(
  columns: 4,
  table.header[API Route][Method][Description][Sample Payload],

  [`/get_sw_release_version`], [GET], [Returns the current software release version], [N/A],
)

== Configuration

#table(
  columns: 4,
  [API Route], [Method], [Description], [Sample Payload],

  [`/get_config`)], [GET], [Returns the current configuration in JSON format], [N/A],
  [`/set_config`], [POST], [Sets the configuration object in JSON format], [Config],
)

== Network and Intialization
=== Network Control

#table(
  columns: 4,
  [API Route],       [Method], [Description],                              [Sample Payload],

  [`/init_network`], [GET],    [Initiates network initialization],         [N/A],
  [`/init_network`], [POST],   [Checks network initialization completion], [CmdRspRslt],
)
=== Axis Initialization
#table(
  columns: 4,
  
  [API Route],   [Method], [Description],                          [Sample Payload],
  
  [`/init_axes`],[POST],   [Initiates axes initialization],        [N/A],
  [`/init_axes`],[GET],    [Checks axes initialization completion],[CmdRspRslt],
)
=== Operation Mode Control
#table(
  columns: 4,
  
  [API Route],   [Method], [Description],                                   [Sample Payload],
  
  [`/req_preop`],[POST],   [Initiates pre-operational mode request],        [N/A],
  [`/req_preop`],[GET],    [Checks pre-operational mode request completion],[CmdRspRslt],
  
  [`/req_op`],   [POST],   [Initiates operational mode request],            [N/A],
  [`/req_op`],   [GET],    [Checks operational mode request completion],    [CmdRspRslt],
)
== Slave Management

#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Sample Payload],
  
  [`/get_number_of_slaves`],[POST],[Initiates slave count],[N/A],
  [`/get_number_of_slaves`],[GET],[Checks slave count request completion],[NumSlvsCmdRsp],
)
== Motion Control
=== Axis Control
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Sample Payload],
  
  [`/axis_servo_on`],[POST],[Initiates servo on command],[AxisData],
  [`/axis_servo_on`],[GET],[Checks servo on completion],[AxisData],
  
  [`/axis_servo_off`],[POST],[Initiates servo off command],[AxisData],
  [`/axis_servo_off`],[GET],[Checks servo off completion],[AxisData],
  
  [`/axis_move_pos_prcn`],[POST],[Initiates absolute position movement],[AxisMovePosPrcnData],
  [`/axis_move_pos_prcn`],[GET],[Checks position movement completion],[AxisMovePosPrcnData],
  
  [`/axis_move_vel_prcn`],[POST],[Initiates velocity movement],[AxisMoveVelPrcnData],
  [`/axis_move_vel_prcn`],[GET],[Checks velocity movement completion],[AxisMoveVelPrcnData],
  
  [`/axis_move_rel_prcn`],[POST],[Initiates relative position movement],[AxisMoveRelPrcnData],
  [`/axis_move_rel_prcn`],[GET],[Checks position movement completion],[AxisMoveRelPrcnData],
  
  [`/AxisWaitMotionDone`],[POST],[Initiates axis motion request],[AxisData],  
  [`/AxisWaitMotionDone`],[GET],[Checks if axis motion is complete],[AxisData],
  
  [`/AxisQuickStop`],[POST],[Initiates axis quick stop request],[AxisData],  
  [`/AxisQuickStop`],[GET],[Checks if axis quick stop is complete],[AxisData],

  [`/AxisClearAlarms`],[POST],[Initiates axis clear alarms request],[AxisData],  
  [`/AxisClearAlarms`],[GET],[Checks if axis clear alarms request is complete],[AxisData],

  [`/AxisGetAlarms`],[POST],[Initiates axis get alarms request],[AxisAlarmsData],  
  [`/AxisGetAlarms`],[GET],[Checks if axis get alarms is complete],[AxisAlarmsData],

  [`/AxisZero`],[POST],[Initiates axis zero request],[AxisData],  
  [`/AxisZero`],[GET],[Checks if axis zero request is complete],[AxisData],
  
)
=== Group Control
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Sample Payload],
  
  [`/group_servo_on`],[POST],[Initiates group servo on],[GroupData],
  [`/group_servo_on`],[GET],[Checks group servo on completion],[GroupData],
  
  [`/group_servo_off`],[POST],[Initiates group servo off],[GroupData],
  [`/group_servo_off`],[GET],[Checks group servo off completion],[GroupData],
  
  [`/group_move_pos_prcn`],[POST],[Initiates group absolute position movement],[GroupMovePosPrcnData],
  [`/group_move_pos_prcn`],[GET],[Checks group position movement completion],[GroupMovePosPrcnData],
  
  [`/group_move_rel_prcn`],[POST],[Initiates group relative position movement],[GroupMovePosPrcnData],
  [`/group_move_rel_prcn`],[GET],[Checks group position movement completion],[GroupMovePosPrcnData],
  
  [`/GroupWaitMotionDone`],[POST],[	Initiates wait for group motion completion],[GroupData],
  [`/GroupWaitMotionDone`],[GET],[Checks if group motion is complete],[GroupData],
  
  [`/get_group_bgn_pos`],[POST],[Intiates getting next motion queue begin position	G],[GroupBgnPosData],
  [`/get_group_bgn_pos`],[GET],[Checks getting next motion queue begin position completion],[GroupBgnPosData],
  
  [`/GroupGetCurrPos`],[POST],[Intiates getting group current position],[GroupCurrPosData],
  [`/GroupGetCurrPos`],[GET],[Checks getting group current position completion],[GroupCurrPosData],

  [`/GroupQuickStop `],[POST],[Intiates group quick stop request ],[GroupData],
  [`/GroupQuickStop `],[GET],[Checks group quick stop request completion],[GroupData],

  [`/GroupClearAlarms`],[POST],[Intiates group clear alarms request],[GroupData],
  [`/GroupClearAlarms`],[GET],[Checks group clear alarms request completion],[GroupData],

  [`/GroupGetAlarms`],[POST],[Intiates group get alarms request],[GroupAlarmsData],
  [`/GroupGetAlarms`],[GET],[Checks group get alarms request completion],[GroupAlarmsData],

  [`/GroupZero `],[POST],[Intiates group zero request ],[GroupData],
  [`/GroupZero `],[GET],[Checks group zero request completion],[GroupData],


)
=== Conveyor Operations
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Sample Payload],
  
  [`/ConvSetSpd`],[POST],[Initiates conveyor speed setting],[ConvSpdData],
  [`/ConvSetSpd`],[GET],[Checks conveyor speed setting completion],[ConvSpdData],
  
  [`/group_conv_intercept_prcn`],[POST],[Initiates conveyor intercept operation],[GroupConvInterceptPrcnData],
  [`/group_conv_intercept_prcn`],[GET],[Checks conveyor intercept completion],[GroupConvInterceptPrcnData],
  
  [`/group_conv_descend_prcn`],[POST],[Initiates conveyor descend operation],[GroupConvPrcnData],
  [`/group_conv_descend_prcn`],[GET],[Checks conveyor descend completion],[GroupConvPrcnData],
  
  [`/group_conv_track_prcn`],[POST],[Initiates conveyor tracking],[GroupConvPrcnData],
  [`/group_conv_track_prcn`],[GET],[Checks conveyor tracking completion],[GroupConvPrcnData],
 
  [`/group_conv_ascend_prcn`],[POST],[Initiates conveyor ascend operation],[GroupConvPrcnData],
  [`/group_conv_ascend_prcn`],[GET],[Checks conveyor ascend completion],[GroupConvPrcnData],
)

== Low-level Control
=== COE (CANopen over EtherCAT) Operations
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Sample Payload],
  
  [`/coe_wr_u8`],[POST],[Initiates U8 write operation],[CoeU8Data],
  [`/coe_wr_u8`],[GET],[Checks U8 write completion],[CoeU8Data],
  
  [`/coe_wr_u16`],[POST],[Initiates U16 write operation],[CoeU16Data],
  [`/coe_wr_u16`],[GET],[Checks U16 write completion],[CoeU16Data],
 
  [`/coe_wr_u32`],[POST],[Initiates U32 write operation],[CoeU32Data],
  [`/coe_wr_u32`],[GET],[Checks U32 write completion],[CoeU32Data],
  
  [`/coe_rd_u8`],[POST],[Initiates U8 read operation],[CoeU8Data],
  [`/coe_rd_u8`],[GET],[Checks U8 read completion],[CoeU8Data],
  
  [`/coe_rd_u16`],[POST],[Initiates U16 read operation],[CoeU16Data],
  [`/coe_rd_u16`],[GET],[Checks U16 read completion],[CoeU16Data],
  
  [`/coe_rd_u32`],[POST],[Initiates U32 read operation],[CoeU32Data],
  [`/coe_rd_u32`],[GET],[Checks U32 read completion],[CoeU32Data],
)

=== CIA402 Operations
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Sample Payload],
  
  [`/set_cia402_op_mode`],[POST],[Initiates CIA402 operation mode setting],[Cia402OpModeData],
  [`/set_cia402_op_mode`],[GET],[Checks CIA402 operation mode setting completion],[Cia402OpModeData],
)
== Position Information
#table(
  columns: 4,
  
  [API Route], [Method], [Description], [Sample Payload],
  
  [`/GroupGetBgnPos`],[POST],[Initiates group beginning position request],[GroupBgnPosData],
  [`/GroupGetBgnPos`],[GET],[Checks group beginning position request completion],[GroupBgnPosData],
 
  [`/AxisGetCurrPos`],[POST],[Initiates group current position request],[AxisCurrPosData],
  [`/AxisGetCurrPos`],[GET],[Checks group current position request completion],[AxisCurrPosData],
)

Note: All endpoints that have POST/GET pairs follow an asynchronous pattern where the operation is initiated with the POST endpoint and its completion can be checked with the GET endpoint.

//#pagebreak()

== Appendix A: Payload Details

#table(
  columns: 3,
  
  [Payload], [Fields], [Types],

  [CmdRspRslt], [`done`], [Boolean],
)

#table(
  columns: 3,
  
  table.header(
    [Payload], 
    [Fields], 
    [Types]
    ),
  
  table.cell(rowspan: 3)[AxisData], [`axs_idx`], [Unsigned Integer],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix B: Motion result error code.]],
  [`done`], [Boolean],

  table.cell(rowspan: 4)[AxisCurrPosData], [`axs_idx`], [Unsigned Integer],
  [`curr_pos`], [64-bit floating point],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix B: Motion result error code.]],
  [`done`], [Boolean],

  table.cell(rowspan: 5)[AxisMovePosPrcnData], [`axs_idx`], [Unsigned Integer],
  [`end_pos`], [64-bit Floating Point],
  [`prcn`], [8-bit Unsigned Integer],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix B: Motion result error code.]],
  [`done`], [Boolean],

  table.cell(rowspan: 5)[AxisMoveVelPrcnData], [`axs_idx`], [Unsigned Integer],
  [`end_vel`], [64-bit Floating Point],
  [`prcn`], [8-bit Unsigned Integer],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix B: Motion result error code.]],
  [`done`], [Boolean],
  
  table.cell(rowspan: 5)[AxisMoveRelPrcnData], [`axs_idx`], [Unsigned Integer],
  [`rel_pos`], [64-bit Floating Point],
  [`prcn`], [8-bit Unsigned Integer],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix B: Motion result error code.]],
  [`done`], [Boolean],

  table.cell(rowspan: 4)[AxisAlarmsData], [`axs_idx`], [Unsigned Integer],
  [`alarms`], [64-bit Unsigned Vector],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix B: Motion result error code.]],
  [`done`], [Boolean],
)

#table(
  columns: 3,
  
  [Payload], [Fields], [Types],
  
  table.cell(rowspan: 3)[GroupData], [`grp_idx`], [Unsigned Integer],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix B: Motion result error code.]],
  [`done`], [Boolean],

  table.cell(rowspan: 6)[GroupMovePosPrcnData], [`grp_idx`], [Unsigned Integer],
  [`end_pos`], [64-bit Floating Vector],
  [`coord_type`], [String],
  [`prcn`], [8-bit Unsigned Integer],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix B: Motion result error code.]],
  [`done`], [Boolean],

  table.cell(rowspan: 6)[GroupMoveRelPrcnData], [`grp_idx`], [Unsigned Integer],
  [`rel_pos`], [64-bit Floating Vector],
  [`coord_type`], [String],
  [`prcn`], [8-bit Unsigned Integer],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix B: Motion result error code.]],
  [`done`], [Boolean],

  table.cell(rowspan: 5)[GroupBgnPosData], [grp_idx], [Unsigned Integer],
  [`coord_type`], [String],
  [`bgn_pos`], [64-bit Floating Vector],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix B: Motion result error code.]],
  [`done`], [Boolean],

  table.cell(rowspan: 5)[GroupCurrPosData], [`grp_idx`], [Unsigned Integer],
  [`joint_pos`], [64-bit Floating Vector],
  [`world_pos`], [64-bit Floating Vector],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix B: Motion result error code.]],
  [`done`], [Boolean],

  table.cell(rowspan: 4)[GroupAlarmsData], [`grp_idx`], [Unsigned Integer],
  [`alarms`], [64-bit Unsigned Vector],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix B: Motion result error code.]],
  [`done`], [Boolean],
)

#table(
  columns: 3,
  
  [Payload], [Fields], [Types],

  table.cell(rowspan: 4)[ConvSpdData], [`cnv_idx`], [Unsigned Integer],
  [`cnv_spd`], [64-bit floating point],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix B: Motion result error code.]],
  [`done`], [Boolean],

  table.cell(rowspan: 9)[GroupConvInterceptPrcnData], [`grp_idx`], [Unsigned Integer],
  [`cnv_idx`], [Unsigned Integer],
  [`prt_idx`], [Unsigned Integer ],
  [`label`], [String],
  [`drop_rz`], [64-bit Floating Point],
  [`prcn`], [8-bit Unsigned Integer],
  [`found`], [Boolean],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix B: Motion result error code.]],
  [`done`], [Boolean],

  table.cell(rowspan: 6)[GroupConvPrcnData], [`grp_idx`], [Unsigned Integer],
  [`cnv_idx`], [Unsigned Integer],
  [`coord_type`], [String],
  [`prcn`], [8-bit Unsigned Integer],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix B: Motion result error code.]],
  [`done`], [Boolean],
)

#table(
  columns: 3,
  
  [Payload], [Fields], [Types],

  table.cell(rowspan: 6)[CoeU8Data], [`slv_idx`], [Unsigned Integer],
  [`index`], [16-bit Unsigned Integer],
  [`sub_index`], [8-bit Unsigned Integer],
  [`val`], [8-bit Unsigned Integer],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix C: ECAT result error code.]],
  [`done`], [Boolean],

  table.cell(rowspan: 6)[CoeU16Data], [`slv_idx`], [Unsigned Integer],
  [`index`], [16-bit Unsigned Integer],
  [`sub_index`], [8-bit Unsigned Integer],
  [`val`], [16-bit Unsigned Integer],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix C: ECAT result error code.]],
  [`done`], [Boolean],

  table.cell(rowspan: 6)[CoeU32Data], [`slv_idx`], [Unsigned Integer],
  [`index`], [16-bit Unsigned Integer],
  [`sub_index`], [8-bit Unsigned Integer],
  [`val`], [32-bit Unsigned Integer],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix C: ECAT result error code.]],
  [`done`], [Boolean],
)

#table(
  columns: 3,
  
  [Payload], [Fields], [Types],

  table.cell(rowspan: 4)[CoeU8Data], [`slv_idx`], [Unsigned Integer],
  [`op_mode`], [8-bit Unsigned Integer],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix C: ECAT result error code.]],
  [`done`], [Boolean],
)

#table(
  columns: 3,
  
  [Payload], [Fields], [Types],

  table.cell(rowspan: 5)[CoeU8Data], [`grp_idx`], [Unsigned Integer],
  [`coord_type`], [String],
  [`bgn_pos`], [64-bit Floating Vector],
  [`rslt`],[16-bit Unsigned Integer \ #emph[See Appendix C: ECAT result error code.]],
  [`done`], [Boolean],
)

== Appendix B: Motion result error codes
#table(
  columns: 2,
  [Value],[Description], 
  [0x0000],[Success],
  [0x1001],[Initialization axes network error],
  [0x1002],[Invalid axis index],
  [0x1003],[Invalid group index],
  [0x1004],[Invalid conveyor index],
  [0x1005],[Invalid container index],
  [0x1006],[Invalid part index],
  [0x1007],[Motion commanded while not servoed on],
  [0x1008],[Joint position limits reached],
  [0x1009],[Joint velocity limits reached],
  [0x100A],[Joint torque limits reached],
  [0x100B],[World position limits reached],
  [0x100C],[World velocity limits reached],
  [0x100D],[World torque limits reached],
  [0x100E],[Small or zero length trajectory append dropped],
  [0x100F],[Servo off commanded while motion running],
  [0x1010],[Axis and group command traj attempting to move the same axis],
  [0x1011],[Conveyor part not found],
  [0x1012],[Conveyor speed not initialized],
  [0x1013],[Conveyor speed exceeds group speed, it is not possible for the robot to catch up with or to track the conveyor],
  [0x1014],[Conveyor intercept solution did not converge, often due to conveyor running too fast relative to the robot],
  [0x1015],[Conveyor vert traj failed, max x vel/acc required during move exceeded],
  [0x1016],[Move append while an alarm present],
  [0x1017],[Move append while a vel move is running],
  [0x1018],[Move append joint traj to a world trajectory on a group that has non unique inv kin solution, is not allowed],
  [0x1019],[Quick stop append traj failed, quick stop already running],
  [0x101A],[Motion command mismatch],
  [0x101B],[Forward kinematics unreachable],
  [0x101C],[Inverse kinematics non convergent],
  [0x101D],[Inverse kinematics unreachable],
  [0x101E],[Inverse kinematics singularity],

  [0xFFFF],[Unspecified error],
)

== Appendix C: ECAT result error codes
#table(
  columns: 2,
  [Value],[Description],
  [0x0000],[Success],
  [0x0001],[Invalid slave index],
  [0x0002],[Uninitialized slave index],
  [0x0003],[Uninitialized station address],
  [0x0004],[Working counter not incremental],
  [0x0005],[Frame receive time out],
  [0x0006],[Frame command mismatch],
  [0x0007],[ESI file not found],
  [0x0008],[SM data cat section not found in SSI],
  [0x0009],[Register responce mismatch],
  [0x000A],[SSI maximum byte length reached],
  [0x000B],[Max retries reached, while polling coe sm1 responce mbox ready status],
  [0x000C],[CoE mbox emergency],
  [0x000D],[CoE mbox abort code],
  [0x000E],[Cia operational mode maximum retries reached],
  [0x000F],[Ecat command mismatch],
)