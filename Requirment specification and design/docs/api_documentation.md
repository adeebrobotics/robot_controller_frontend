# Robot Controller API Documentation
Version: 1.2.0
Last Updated: 2025-07-01

## System Information

| API Route                 | Method | Description                                  | Sample Payload |
|---------------------------|--------|----------------------------------------------|----------------|
| `/get_sw_release_version` | GET    | Returns the current software release version | N/A            |

## Configuration

| API Route     | Method | Description                                           | Sample Payload |
|---------------|--------|-------------------------------------------------------|----------------|
| `/get_config` | GET    | Returns the current configuration in JSON format      | N/A            |
| `/set_config` | POST   | Configuration object in JSON format<br>Status message | Config         | 

## Network and Initialization

### Network Control

| API Route       | Method | Description                              | Sample Payload |
|-----------------|--------|------------------------------------------|----------------|
| `/init_network` | POST   | Initiates network initialization         | N/A            |
| `/init_network` | GET    | Checks network initialization completion | [CmdRspRslt](#cmdrsprslt) |

### Axis Initialization

| API Route    | Method | Description                           | Sample Payload |
|--------------|--------|---------------------------------------|----------------|
| `/init_axes` | POST   | Initiates axes initialization         | N/A            |
| `/init_axes` | GET    | Checks axes initialization completion | [CmdRspRslt](#cmdrsprslt) |

### Operation Mode Control

| API Route    | Method | Description                                    | Sample Payload |
|--------------|--------|------------------------------------------------|----------------|
| `/req_preop` | POST   | Initiates pre-operational mode request         | N/A            |
| `/req_preop` | GET    | Checks pre-operational mode request completion | [CmdRspRslt](#cmdrsprslt) |
| `/req_op`    | POST   | Initiates operational mode request             | N/A            |
| `/req_op`    | GET    | Checks operational mode request completion     | [CmdRspRslt](#cmdrsprslt) |

## Slave Management

| API Route               | Method | Description                           | Sample Payload |
|-------------------------|--------|---------------------------------------|----------------|
| `/get_number_of_slaves` | POST   | Initiates slave count request         | N/A            |
| `/get_number_of_slaves` | GET    | Checks slave count request completion | [NumSlvsCmdRsp](#numslvscmdrsp) |

## Motion Control

### Axis Control

| API Route             | Method | Description                         | Sample Payload      |
|-----------------------|--------|-------------------------------------|---------------------|
| `/axis_servo_on`      | POST   | Initiates servo on command          | AxisData            |
| `/axis_servo_on`      | GET    | Checks servo on completion          | AxisData            |
| `/axis_servo_off`     | POST   | Initiates servo off command         | AxisData            |
| `/axis_servo_off`     | GET    | Checks servo off completion         | AxisData            |
| `/axis_move_pos_prcn` | POST   | Initiates absolute position movement| AxisMovePosPrcnData |
| `/axis_move_pos_prcn` | GET    | Checks position movement completion | AxisMovePosPrcnData |
| `/axis_move_vel_prcn` | POST   | Initiates velocity movement         | AxisMoveVelPrcnData |
| `/axis_move_vel_prcn` | GET    | Checks velocity movement completion | AxisMoveVelPrcnData |
| `/axis_move_rel_prcn` | POST   | Initiates relative position movement| AxisMoveRelPrcnData |
| `/axis_move_rel_prcn` | GET    | Checks position movement completion | AxisMoveRelPrcnData |

#### Payload Details

| Payload             | Fields  | Types                  |
|---------------------|---------|------------------------|
| AxisData            | axs_idx | Unsigned Integer       |
|                     | done    | Boolean                |
| AxisMovePosPrcnData | axs_idx | Unsigned Integer       |
|                     | end_pos | 64-bit Floating Point  |
|                     | prcn    | 8-bit Unsigned Integer |
|                     | done    | Boolean                |
| AxisMoveVelPrcnData | axs_idx | Unsigned Integer       |
|                     | end_vel | 64-bit Floating Point  |
|                     | prcn    | 8-bit Unsigned Integer |
|                     | done    | Boolean                |
| AxisMoveRelPrcnData | axs_idx | Unsigned Integer       |
|                     | rel_pos | 64-bit Floating Point  |
|                     | prcn    | 8-bit Unsigned Integer |
|                     | done    | Boolean                |

### Group Control

| API Route                 | Method | Description                                                  | Sample Payload       |
|---------------------------|--------|--------------------------------------------------------------|----------------------|
| `/group_servo_on`         | POST   | Initiates group servo on                                     | GroupData            |
| `/group_servo_on`         | GET    | Checks group servo on completion                             | GroupData            |
| `/group_servo_off`        | POST   | Initiates group servo off                                    | GroupData            |
| `/group_servo_off`        | GET    | Checks group servo off completion                            | GroupData            |
| `/group_move_pos_prcn`    | POST   | Initiates group absolute position movement                   | GroupMovePosPrcnData |
| `/group_move_pos_prcn`    | GET    | Checks group position movement completion                    | GroupMovePosPrcnData |
| `/group_move_rel_prcn`    | POST   | Initiates group relative position movement                   | GroupMoveRelPrcnData |
| `/group_move_rel_prcn`    | GET    | Checks group position movement completion                    | GroupMoveRelPrcnData |
| `/group_wait_motion_done` | POST   | Initiates wait for motion completion                         | GroupData            |
| `/group_wait_motion_done` | GET    | Checks if motion is complete                                 | GroupData            |
| `/get_group_bgn_pos`      | POST   | Intiates getting next motion queue begin position            | GroupBgnPosData      |
| `/get_group_bgn_pos`      | GET    | Checks getting next motion queue begin position completion   | GroupBgnPosData      |
| `/get_group_curr_pos`     | POST   | Intiates getting group current position                      | GroupCurrPosData     |
| `/get_group_curr_pos`     | GET    | Checks getting group current position completion             | GroupCurrPosData     |

#### Payload Details

| Payload              | Fields     | Types                  |
|----------------------|------------|------------------------|
| GroupData            | grp_idx    | Unsigned Integer       |
|                      | done       | Boolean                |
| GroupMovePosPrcnData | grp_idx    | Unsigned Integer       |
|                      | end_pos    | 64-bit Floating Vector |
|                      | coord_type | String                 |
|                      | prcn       | 8-bit Unsigned Integer |
|                      | done       | Boolean                |
| GroupMoveRelPrcnData | grp_idx    | Unsigned Integer       |
|                      | rel_pos    | 64-bit Floating Vector |
|                      | coord_type | String                 |
|                      | prcn       | 8-bit Unsigned Integer |
|                      | done       | Boolean                |
| GroupBgnPosData      | grp_idx    | Unsigned Integer       |
|                      | coord_type | String                 |
|                      | bgn_pos    | 64-bit Floating Vector |
|                      | done       | Boolean                |
| GroupCurrPosData     | grp_idx    | Unsigned Integer       |
|                      | joint_pos  | 64-bit Floating Vector |
|                      | world_pos  | 64-bit Floating Vector |
|                      | done       | Boolean                |

### Conveyor Operations

| API Route                    | Method | Description                              | Sample Payload             |
|------------------------------|--------|------------------------------------------|----------------------------|
| `/set_conv_spd`              | POST   | Initiates conveyor speed setting         | ConvSpdData                |
| `/set_conv_spd`              | GET    | Checks conveyor speed setting completion | ConvSpdData                |
| `/group_conv_intercept_prcn` | POST   | Initiates conveyor intercept operation   | GroupConvInterceptPrcnData |
| `/group_conv_intercept_prcn` | GET    | Checks conveyor intercept completion     | GroupConvInterceptPrcnData |
| `/group_conv_descend_prcn`   | POST   | Initiates conveyor descend operation     | GroupConvPrcnData          |
| `/group_conv_descend_prcn`   | GET    | Checks conveyor descend completion       | GroupConvPrcnData          |
| `/group_conv_track_prcn`     | POST   | Initiates conveyor tracking              | GroupConvPrcnData          |
| `/group_conv_track_prcn`     | GET    | Checks conveyor tracking completion      | GroupConvPrcnData          |
| `/group_conv_ascend_prcn`    | POST   | Initiates conveyor ascend operation      | GroupConvPrcnData          |
| `/group_conv_ascend_prcn`    | GET    | Checks conveyor ascend completion        | GroupConvPrcnData          |
 
#### Payload Details

| Payload                     | Fields           | Types                  |
|-----------------------------|------------------|------------------------|
| ConvSpdData                 | cnv_idx          | Unsigned Integer       |
|                             | cnv_spd          | 64-bit floating point  |
|                             | done             | Boolean                |
| GroupConvInterceptPrcnData  | grp_idx          | Unsigned Integer       |
|                             | cnv_idx          | Unsigned Integer       |
|                             | prt_idx          | Unsigned Integer       |
|                             | label            | String                 |
|                             | drop_rz          | 64-bit Floating Point  |
|                             | prcn             | 8-bit Unsigned Integer |
|                             | found            | Boolean                |
|                             | done             | Boolean                |
| GroupConvPrcnData           | grp_idx          | Unsigned Integer       |
|                             | cnv_idx          | Unsigned Integer       |
|                             | prcn             | 8-bit Unsigned Integer |
|                             | done             | Boolean                |




## Low-level Control

### COE (CANopen over EtherCAT) Operations

| API Route     | Method | Description                   | Sample Payload |
|---------------|--------|-------------------------------|----------------|
| `/coe_wr_u8`  | POST   | Initiates U8 write operation  | [CoeU8Data](#coeu8data) |
| `/coe_wr_u8`  | GET    | Checks U8 write completion    | [CoeU8Data](#coeu8data) |
| `/coe_wr_u16` | POST   | Initiates U16 write operation | [CoeU16Data](#coeu16data) |
| `/coe_wr_u16` | GET    | Checks U16 write completion   | [CoeU16Data](#coeu16data) |
| `/coe_wr_u32` | POST   | Initiates U32 write operation | [CoeU32Data](#coeu32data) |
| `/coe_wr_u32` | GET    | Checks U32 write completion   | [CoeU32Data](#coeu32data) |
| `/coe_rd_u8`  | POST   | Initiates U8 read operation   | [CoeU8Data](#coeu8data) |
| `/coe_rd_u8`  | GET    | Checks U8 read completion     | [CoeU8Data](#coeu8data) |
| `/coe_rd_u16` | POST   | Initiates U16 read operation  | [CoeU16Data](#coeu16data) |
| `/coe_rd_u16` | GET    | Checks U16 read completion    | [CoeU16Data](#coeu16data) |
| `/coe_rd_u32` | POST   | Initiates U32 read operation  | [CoeU32Data](#coeu32data) |
| `/coe_rd_u32` | GET    | Checks U32 read completion    | [CoeU32Data](#coeu32data) |

### CIA402 Operations

| API Route             | Method | Description                                     | Sample Payload |
|-----------------------|--------|-------------------------------------------------|----------------|
| `/set_cia402_op_mode` | POST   | Initiates CIA402 operation mode setting         | [Cia402OpModeData](#cia402opmodedata) |
| `/set_cia402_op_mode` | GET    | Checks CIA402 operation mode setting completion | [Cia402OpModeData](#cia402opmodedata) |

## Position Information

| API Route            | Method | Description                                        | Sample Payload |
|----------------------|--------|----------------------------------------------------|----------------|
| `/get_group_bgn_pos` | POST   | Initiates group beginning position request         | [GroupBgnPosData](#groupbgnposdata) |
| `/get_group_bgn_pos` | GET    | Checks group beginning position request completion | [GroupBgnPosData](#groupbgnposdata) |

Note: All endpoints that have POST/GET pairs follow an asynchronous pattern where the operation is initiated with the POST endpoint and its completion can be checked with the GET endpoint.

## Appendix: Payload Details

### Basic Payloads
#### CmdRspRslt
| Fields | Types   |
|--------|---------|
| done   | Boolean |

#### NumSlvsCmdRsp
| Fields     | Types            |
|------------|------------------|
| num_slaves | Unsigned Integer |
| success    | Boolean          |
| done       | Boolean          |

### Motion Control Payloads
#### AxisData
| Fields  | Types                  |
|---------|------------------------|
| axs_idx | Unsigned Integer       |
| done    | Boolean                |

#### AxisMovePosDefData
| Fields  | Types                  |
|---------|------------------------|
| axs_idx | Unsigned Integer       |
| end_pos | 64-bit Floating Point  |
| prcn    | 8-bit Unsigned Integer |
| done    | Boolean                |

#### AxisMoveVelDefData
| Fields  | Types                  |
|---------|------------------------|
| axs_idx | Unsigned Integer       |
| end_vel | 64-bit Floating Point  |
| prcn    | 8-bit Unsigned Integer |
| done    | Boolean                |

#### GroupData
| Fields  | Types                  |
|---------|------------------------|
| grp_idx | Unsigned Integer       |
| done    | Boolean                |

#### GroupMovePosDefData
| Fields     | Types                  |
|------------|------------------------|
| grp_idx    | Unsigned Integer       |
| end_pos    | 64-bit Floating Vector |
| coord_type | String                 |
| prcn       | 8-bit Unsigned Integer |
| done       | Boolean                |

### Conveyor Operation Payloads
#### ConvSpdData
| Fields  | Types                  |
|---------|------------------------|
| cnv_idx | Unsigned Integer       |
| cnv_spd | 64-bit floating point  |
| done    | Boolean                |

#### GroupConvInterceptDefData
| Fields     | Types                  |
|------------|------------------------|
| grp_idx    | Unsigned Integer       |
| cnv_idx    | Unsigned Integer       |
| prt_idx    | Unsigned Integer       |
| label      | String                 |
| drop_rz    | 64-bit Floating Point  |
| prcn       | 8-bit Unsigned Integer |
| found      | Boolean                |
| done       | Boolean                |

#### GroupConvDefData
| Fields  | Types                  |
|---------|------------------------|
| grp_idx | Unsigned Integer       |
| cnv_idx | Unsigned Integer       |
| prcn    | 8-bit Unsigned Integer |
| done    | Boolean                |

### Low-level Control Payloads
#### CoeU8Data
| Fields    | Types                   |
|-----------|-------------------------|
| slv_idx   | Unsigned Integer        |
| index     | 16-bit Unsigned Integer |
| sub_index | 8-bit Unsigned Integer  |
| val       | 8-bit Unsigned Integer  |
| done      | Boolean                 |

#### CoeU16Data
| Fields    | Types                   |
|-----------|-------------------------|
| slv_idx   | Unsigned Integer        |
| index     | 16-bit Unsigned Integer |
| sub_index | 8-bit Unsigned Integer  |
| val       | 16-bit Unsigned Integer |
| done      | Boolean                 |

#### CoeU32Data
| Fields    | Types                   |
|-----------|-------------------------|
| slv_idx   | Unsigned Integer        |
| index     | 16-bit Unsigned Integer |
| sub_index | 8-bit Unsigned Integer  |
| val       | 32-bit Unsigned Integer |
| done      | Boolean                 |

#### Cia402OpModeData
| Fields    | Types                   |
|-----------|-------------------------|
| slv_idx   | Unsigned Integer        |
| op_mode   | 8-bit Unsigned Integer  |
| done      | Boolean                 |

### Position Information Payloads
#### GroupBgnPosData
| Fields     | Types                   |
|------------|-------------------------|
| grp_idx    | Unsigned Integer        |
| coord_type | String                  |
| bgn_pos    | 64-bit Floating Vector  |
| done       | Boolean                 |
