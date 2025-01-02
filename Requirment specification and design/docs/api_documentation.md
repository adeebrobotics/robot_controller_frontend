# Robot Controller API Documentation
Version: 1.2.0
Last Updated: 2025-02-01

## System Information

| API Route | Method | Description | Sample Payload |
|-----------|--------|-------------|----------------|
| `/get_sw_release_version` | GET | Returns the current software release version | N/A |

## Configuration

| API Route | Method | Description | Sample Payload |
|-----------|--------|-------------|----------------|
| `/get_config` | GET | Returns the current configuration in JSON format | N/A |
| `/set_config` | POST | Configuration object in JSON format<br>Status message | Config |

## Network and Initialization

### Network Control

| API Route | Method | Description | Sample Payload |
|-----------|--------|-------------|----------------|
| `/init_network` | POST | Initiates network initialization | N/A |
| `/init_network` | GET | Checks network initialization completion | CmdRspRslt |

### Axis Initialization

| API Route | Method | Description | Sample Payload |
|-----------|--------|-------------|----------------|
| `/init_axes` | POST | Initiates axes initialization | N/A |
| `/init_axes` | GET | Checks axes initialization completion | CmdRspRslt |

### Operation Mode Control

| API Route | Method | Description | Sample Payload |
|-----------|--------|-------------|----------------|
| `/req_preop` | POST | Initiates pre-operational mode request | N/A |
| `/req_preop` | GET | Checks pre-operational mode request completion | CmdRspRslt |
| `/req_op` | POST | Initiates operational mode request | N/A |
| `/req_op` | GET | Checks operational mode request completion | CmdRspRslt |

## Slave Management

| API Route | Method | Description | Sample Payload |
|-----------|--------|-------------|----------------|
| `/get_number_of_slaves` | POST | Initiates slave count request | N/A |
| `/get_number_of_slaves` | GET | Checks slave count request completion | NumSlvsCmdRsp |

## Motion Control

### Axis Control

| API Route | Method | Description | Sample Payload |
|-----------|--------|-------------|----------------|
| `/axis_servo_on` | POST | Initiates servo on command | AxisData |
| `/axis_servo_on` | GET | Checks servo on completion | AxisData |
| `/axis_servo_off` | POST | Initiates servo off command | AxisData |
| `/axis_servo_off` | GET | Checks servo off completion | AxisData |
| `/axis_move_pos_def` | POST | Initiates position movement | AxisMovePosDefData |
| `/axis_move_pos_def` | GET | Checks position movement completion | AxisMovePosDefData |
| `/axis_move_vel_def` | POST | Initiates velocity movement | AxisMoveVelDefData |
| `/axis_move_vel_def` | GET | Checks velocity movement completion | AxisMoveVelDefData |

### Group Control

| API Route | Method | Description | Sample Payload |
|-----------|--------|-------------|----------------|
| `/group_servo_on` | POST | Initiates group servo on | GroupData |
| `/group_servo_on` | GET | Checks group servo on completion | GroupData |
| `/group_servo_off` | POST | Initiates group servo off | GroupData |
| `/group_servo_off` | GET | Checks group servo off completion | GroupData |
| `/group_move_pos_def` | POST | Initiates group position movement | GroupMovePosDefData |
| `/group_move_pos_def` | GET | Checks group position movement completion | GroupMovePosDefData |
| `/group_wait_motion_done` | POST | Initiates wait for motion completion | GroupData |
| `/group_wait_motion_done` | GET | Checks if motion is complete | GroupData |

### Conveyor Operations

| API Route | Method | Description | Sample Payload |
|-----------|--------|-------------|----------------|
| `/set_conv_spd` | POST | Initiates conveyor speed setting | ConvSpdData |
| `/set_conv_spd` | GET | Checks conveyor speed setting completion | ConvSpdData |
| `/group_conv_intercept_def` | POST | Initiates conveyor intercept operation | GroupConvInterceptDefData |
| `/group_conv_intercept_def` | GET | Checks conveyor intercept completion | GroupConvInterceptDefData |
| `/group_conv_descend_def` | POST | Initiates conveyor descend operation | GroupConvDefData |
| `/group_conv_descend_def` | GET | Checks conveyor descend completion | GroupConvDefData |
| `/group_conv_track_def` | POST | Initiates conveyor tracking | GroupConvDefData |
| `/group_conv_track_def` | GET | Checks conveyor tracking completion | GroupConvDefData |
| `/group_conv_ascend_def` | POST | Initiates conveyor ascend operation | GroupConvDefData |
| `/group_conv_ascend_def` | GET | Checks conveyor ascend completion | GroupConvDefData |

## Low-level Control

### COE (CANopen over EtherCAT) Operations

| API Route | Method | Description | Sample Payload |
|-----------|--------|-------------|----------------|
| `/coe_wr_u8` | POST | Initiates U8 write operation | CoeU8Data |
| `/coe_wr_u8` | GET | Checks U8 write completion | CoeU8Data |
| `/coe_wr_u16` | POST | Initiates U16 write operation | CoeU16Data |
| `/coe_wr_u16` | GET | Checks U16 write completion | CoeU16Data |
| `/coe_wr_u32` | POST | Initiates U32 write operation | CoeU32Data |
| `/coe_wr_u32` | GET | Checks U32 write completion | CoeU32Data |
| `/coe_rd_u8` | POST | Initiates U8 read operation | CoeU8Data |
| `/coe_rd_u8` | GET | Checks U8 read completion | CoeU8Data |
| `/coe_rd_u16` | POST | Initiates U16 read operation | CoeU16Data |
| `/coe_rd_u16` | GET | Checks U16 read completion | CoeU16Data |
| `/coe_rd_u32` | POST | Initiates U32 read operation | CoeU32Data |
| `/coe_rd_u32` | GET | Checks U32 read completion | CoeU32Data |

### CIA402 Operations

| API Route | Method | Description | Sample Payload |
|-----------|--------|-------------|----------------|
| `/set_cia402_op_mode` | POST | Initiates CIA402 operation mode setting | Cia402OpModeData |
| `/set_cia402_op_mode` | GET | Checks CIA402 operation mode setting completion | Cia402OpModeData |

## Position Information

| API Route | Method | Description | Sample Payload |
|-----------|--------|-------------|----------------|
| `/get_group_bgn_pos` | POST | Initiates group beginning position request | GroupBgnPosData |
| `/get_group_bgn_pos` | GET | Checks group beginning position request completion | GroupBgnPosData |

Note: All endpoints that have POST/GET pairs follow an asynchronous pattern where the operation is initiated with the POST endpoint and its completion can be checked with the GET endpoint.
