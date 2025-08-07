# Adeeb Robotics Controller API Documentation

Version: 1.0.0  
Last Updated: 2025-05-02

## API Endpoints

### System Information
| API Route | Method | Description | Payload Type |
|-----------|--------|-------------|--------------|
| `/get_sw_release_version` | GET | Returns software version | N/A |

### Configuration
| API Route | Method | Description | Payload Type |
|-----------|--------|-------------|--------------|
| `/get_config` | GET | Get current configuration | N/A |
| `/set_config` | POST | Set configuration | Config |

### Network and Initialization
#### Network Control
| API Route | Method | Description | Payload Type |
|-----------|--------|-------------|--------------|
| `/init_network` | GET/POST | Network initialization | CmdRspRslt |

#### Axis Initialization
| API Route | Method | Description | Payload Type |
|-----------|--------|-------------|--------------|
| `/init_axes` | GET/POST | Axes initialization | CmdRspRslt |

#### Operation Mode
| API Route | Method | Description | Payload Type |
|-----------|--------|-------------|--------------|
| `/req_preop` | GET/POST | Request pre-operational mode | CmdRspRslt |
| `/req_op` | GET/POST | Request operational mode | CmdRspRslt |

### Slave Management
| API Route | Method | Description | Payload Type |
|-----------|--------|-------------|--------------|
| `/get_number_of_slaves` | GET/POST | Get/check slave count | NumSlvsCmdRsp |

### Motion Control
#### Axis Control
| API Route | Method | Description | Payload Type |
|-----------|--------|-------------|--------------|
| `/axis_servo_on` | GET/POST | Control servo on | AxisData |
| `/axis_servo_off` | GET/POST | Control servo off | AxisData |
| `/axis_move_pos` | GET/POST | Absolute position move | AxisMovePosData |
| `/axis_move_vel` | GET/POST | Velocity move | AxisMoveVelData |
| `/axis_move_rel` | GET/POST | Relative position move | AxisMoveRelData |
| `/axis_get_curr_pos` | GET/POST | Get current position | AxisCurrPosData |
| `/axis_write_dig_out` | GET/POST | Digital write to axis motion queue | AxisDigOutData |
| `/axis_wait_motion_done` | GET/POST | Wait for motion completion | AxisData |
| `/axis_quick_stop` | GET/POST | Quick stop axis | AxisData |
| `/axis_clear_alarms` | GET/POST | Clear axis alarms | AxisData |
| `/axis_get_alarms` | GET/POST | Get axis alarms | AxisAlarmsData |
| `/axis_zero` | GET/POST | Zero axis position | AxisData |
| `/axis_sleep` | GET/POST | Axis sleep | AxisSleepData |
| `/axis_set_spd_prcn` | GET/POST | Set axis speed percent | AxisSpdPrcnData |
| `/axis_get_spd_prcn` | GET/POST | Get axis speed percent | AxisSpdPrcnData |

#### Group Control
| API Route | Method | Description | Payload Type |
|-----------|--------|-------------|--------------|
| `/group_servo_on` | GET/POST | Group servo on | GroupData |
| `/group_servo_off` | GET/POST | Group servo off | GroupData |
| `/group_move_pos` | GET/POST | Group absolute move | GroupMovePosData |
| `/group_move_rel` | GET/POST | Group relative move | GroupMoveRelData |
| `/group_end_eff_engage` | GET/POST | Group end effector engagement | GroupData |
| `/group_end_eff_eject` | GET/POST | Group end effector eject | GroupData |
| `/group_end_eff_clear` | GET/POST | Group end effector clear | GroupData |
| `/group_get_bgn_pos` | GET/POST | Get next motion position | GroupBgnPosData |
| `/group_get_curr_pos` | GET/POST | Get current position | GroupCurrPosData |
| `/group_write_dig_out` | GET/POST | Digital write to group motion queue | GroupDigOutData |
| `/group_wait_motion_done` | GET/POST | Wait for group motion | GroupData |
| `/group_quick_stop` | GET/POST | Quick stop group | GroupData |
| `/group_clear_alarms` | GET/POST | Clear group alarms | GroupData |
| `/group_get_alarms` | GET/POST | Get group alarms | GroupAlarmsData |
| `/group_zero` | GET/POST | Zero group position | GroupData |
| `/group_sleep` | GET/POST | Group sleep | GroupSleepData |
| `/group_set_spd_prcn` | GET/POST | Set group speed percent | GroupSpdPrcnData |
| `/group_get_spd_prcn` | GET/POST | Get group speed percent | GroupSpdPrcnData |
| `/clear_alarms` | GET/POST | Clear all alarms | MotnCmdData |
| `/emergency_stop` | GET/POST | Emergency stop | MotnCmdData |

### Position Information
| API Route | Method | Description | Payload Type |
|-----------|--------|-------------|--------------|
| `/get_axis_curr_pos` | GET/POST | Get axis current position | AxisCurrPosData |
| `/get_group_curr_pos` | GET/POST | Get group current position | GroupCurrPosData |

### Conveyor Operations
| API Route | Method | Description | Payload Type |
|-----------|--------|-------------|--------------|
| `/conv_set_spd` | GET/POST | Set conveyor speed | ConvSpdData |
| `/group_conv_intercept` | GET/POST | Conveyor intercept | GroupConvInterceptData |
| `/group_conv_descend` | GET/POST | Conveyor descend | GroupConvData |
| `/group_conv_track_pickup` | GET/POST | Conveyor tracking pickup | GroupConvData |
| `/group_conv_track_dropoff` | GET/POST | Conveyor tracking dropoff | GroupConvData |
| `/group_conv_ascend` | GET/POST | Conveyor ascend | GroupConvData |
| `/group_conv_pickup` | GET/POST | Group conveyor pickup | GroupConvInterceptData |

### Container Operations
| API Route | Method | Description | Payload Type |
|-----------|--------|-------------|--------------|
| `/group_cont_intercept_dropoff` | GET/POST | Container intercept dropoff | GroupContInterceptData |
| `/group_cont_intercept_pickup` | GET/POST | Container intercept pickup | GroupContInterceptData |
| `/group_cont_descend` | GET/POST | Container descend | GroupContData |
| `/group_cont_track_dropoff` | GET/POST | Track container dropoff | GroupContData |
| `/group_cont_track_pickup` | GET/POST | Track container pickup | GroupContData |
| `/group_cont_ascend` | GET/POST | Container ascend | GroupContData |
| `/group_cont_dropoff` | GET/POST | Container dropoff | GroupContInterceptData |
| `/group_cont_pickup` | GET/POST | Container pickup | GroupContInterceptData |
| `/cont_set_empty` | GET/POST | Set container empty | ContData |
| `/cont_set_full` | GET/POST | Set container full | ContPartData |

### Low-level Control
#### COE (CANopen over EtherCAT) Operations
| API Route | Method | Description | Payload Type |
|-----------|--------|-------------|--------------|
| `/coe_wr_u8` | GET/POST | Write U8 value | CoeU8Data |
| `/coe_wr_u16` | GET/POST | Write U16 value | CoeU16Data |
| `/coe_wr_u32` | GET/POST | Write U32 value | CoeU32Data |
| `/coe_rd_u8` | GET/POST | Read U8 value | CoeU8Data |
| `/coe_rd_u16` | GET/POST | Read U16 value | CoeU16Data |
| `/coe_rd_u32` | GET/POST | Read U32 value | CoeU32Data |

#### CIA402 Operations
| API Route | Method | Description | Payload Type |
|-----------|--------|-------------|--------------|
| `/set_cia402_op_mode` | GET/POST | Set CIA402 operation mode | Cia402OpModeData |

## Payload Types

### Common Fields
Most payloads include these common fields:
- `done`: Boolean - Operation completion status
- `rslt`: uint16 - Result/error code

### Basic Payloads
#### CmdRspRslt
- `done`: Boolean

### Axis Payloads
#### AxisData
- `axs_idx`: uint
- `rslt`: uint16
- `done`: Boolean

#### AxisCurrPosData
- `axs_idx`: uint
- `curr_pos`: float64
- `rslt`: uint16
- `done`: Boolean

#### AxisMovePosData
- `axs_idx`: uint
- `end_pos`: float64
- `rslt`: uint16
- `done`: Boolean

#### AxisMoveVelData
- `axs_idx`: uint
- `end_vel`: float64
- `rslt`: uint16
- `done`: Boolean

#### AxisMoveRelData
- `axs_idx`: uint
- `rel_pos`: float64
- `rslt`: uint16
- `done`: Boolean

#### AxisDigOutData
- `axs_idx`: uint
- `bit_off`: uint8
- `val`: boolean
- `rslt`: uint16
- `done`: Boolean

#### AxisAlarmsData
- `axs_idx`: uint
- `alarms`: uint64[]
- `rslt`: uint16
- `done`: Boolean

#### AxisSleepData
- `axs_idx`: uint
- `t_tot`: float64
- `rslt`: uint16
- `done`: Boolean

#### AxisSpdPrcnData
- `axs_idx`: uint
- `prcn`: uint8
- `rslt`: uint16
- `done`: Boolean

### Group Payloads
#### GroupData
- `grp_idx`: uint
- `rslt`: uint16
- `done`: Boolean

#### GroupMovePosData
- `grp_idx`: uint
- `end_pos`: float64[]
- `coord_type`: string
- `rslt`: uint16
- `done`: Boolean

#### GroupMoveRelData
- `grp_idx`: uint
- `rel_pos`: float64[]
- `coord_type`: string
- `rslt`: uint16
- `done`: Boolean

#### GroupDigOutData
- `grp_idx`: uint
- `axs_idx`: uint
- `bit_off`: uint8
- `val`: boolean
- `rslt`: uint16
- `done`: Boolean

#### GroupBgnPosData
- `grp_idx`: uint
- `coord_type`: string
- `bgn_pos`: float64[]
- `rslt`: uint16
- `done`: Boolean

#### GroupCurrPosData
- `grp_idx`: uint
- `joint_pos`: float64[]
- `world_pos`: float64[]
- `rslt`: uint16
- `done`: Boolean

#### GroupAlarmsData
- `grp_idx`: uint
- `alarms`: uint64[]
- `rslt`: uint16
- `done`: Boolean

#### GroupSleepData
- `grp_idx`: uint
- `t_tot`: float64
- `rslt`: uint16
- `done`: Boolean

#### GroupSpdPrcnData
- `grp_idx`: uint
- `prcn`: uint8
- `rslt`: uint16
- `done`: Boolean

#### MotnCmdData
- `rslt`: uint16
- `done`: Boolean

### Conveyor Payloads
#### ConvSpdData
- `cnv_idx`: uint
- `cnv_spd`: float64
- `rslt`: uint16
- `done`: Boolean

#### GroupConvInterceptData
- `grp_idx`: uint
- `cnv_idx`: uint
- `prt_idx`: uint
- `label`: string
- `drop_rz`: float64
- `found`: Boolean
- `rslt`: uint16
- `done`: Boolean

#### GroupConvData
- `grp_idx`: uint
- `cnv_idx`: uint
- `coord_type`: string
- `rslt`: uint16
- `done`: Boolean

### Container Payloads
#### GroupContInterceptData
- `grp_idx`: uint
- `cnt_idx`: uint
- `prt_idx`: uint
- `rslt`: uint16
- `done`: Boolean

#### GroupContData
- `grp_idx`: uint
- `cnt_idx`: uint
- `rslt`: uint16
- `done`: Boolean

#### ContData
- `cnt_idx`: uint
- `rslt`: uint16
- `done`: Boolean

#### ContPartData
- `cnt_idx`: uint
- `prt_idx`: uint
- `rslt`: uint16
- `done`: Boolean

### Low-level Payloads
#### CoeU8Data
- `slv_idx`: uint
- `index`: uint16
- `sub_index`: uint8
- `val`: uint8
- `rslt`: uint16
- `done`: Boolean

#### CoeU16Data
- `slv_idx`: uint
- `index`: uint16
- `sub_index`: uint8
- `val`: uint16
- `rslt`: uint16
- `done`: Boolean

#### CoeU32Data
- `slv_idx`: uint
- `index`: uint16
- `sub_index`: uint8
- `val`: uint32
- `rslt`: uint16
- `done`: Boolean

#### Cia402OpModeData
- `slv_idx`: uint
- `op_mode`: uint8
- `rslt`: uint16
- `done`: Boolean

## API Pattern
1. For operations that take time to complete:
   - Send initial request with POST
   - Check completion status with GET
   - Both calls use same endpoint
2. All responses follow standard format with success/error indication
3. Simulation mode supported for testing
