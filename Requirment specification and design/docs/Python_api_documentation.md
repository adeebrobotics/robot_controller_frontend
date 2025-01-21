# Robot Controller Python API Documentation
Version: 1.2.0
Last Updated: 2025-08-01

## Network and Initialization

### Network Control

| API Route       | Description                              | Sample Payload |
|-----------------|------------------------------------------|----------------|
| `/init_network` | Initiates slave network                  | N/A            |

### Axis Initialization

| API Route    | Description                           | Sample Payload |
|--------------|---------------------------------------|----------------|
| `/init_axes` | Initiates axes initialization         | N/A            |

### Operation Mode Control

| API Route    | Description                                    | Sample Payload |
|--------------|------------------------------------------------|----------------|
| `/req_preop` | Initiates pre-operational mode request         | N/A            |
| `/req_op`    | Initiates operational mode request             | N/A            |

## Slave Management

| API Route               | Description                           | Sample Payload |
|-------------------------|---------------------------------------|----------------|
| `/get_number_of_slaves` | Initiates slave count request         | N/A            |

## Motion Control

### Axis Control

| API Route                | Description                                       | Sample Payload         |
|--------------------------|---------------------------------------------------|------------------------|
| `/axis_servo_on`         | Initiates servo on command                        | axs_idx                |    
| `/axis_servo_off`        | Initiates servo off command                       | axs_idx                | 
| `/axis_move_pos_def`     | Initiates position movement                       | axs_idx, end_pos, prcn |
| `/axis_move_vel_def`     | Initiates velocity movement                       | axs_idx, end_vel, prcn |
| `/axis_wait_motion_done` | Initiates wait for axis motion completion         | axs_idx                |


#### Payload Details

| Payload            | Types                  |
|--------------------|------------------------|
| axs_idx            | Unsigned Integer       |
| end_pos            | 64-bit floating point  |
| end_vel            | 64-bit floating point  |
| prcn               | 8-bit Unsigned Integer |

### Group Control

| API Route                 | Description                                                       | Sample Payload                                 |
|---------------------------|-------------------------------------------------------------------|------------------------------------------------|
| `/group_servo_on`         | Initiates group servo on                                          | grp_idx                                        |
| `/group_servo_off`        | Initiates group servo off                                         | grp_idx                                        |
| `/group_move_pos_def`     | Initiates group position movement                                 | grp_idx, end_pos, coord_type, prcn             |
| `/group_wait_motion_done` | Initiates wait for motion completion                              | grp_idx                                        |
| `/get_group_bgn_pos`      | Initiates begin position for the following trajectory             | grp_idx, coord_type, vector                    |

#### Payload Details

| Payload             | Types                   |
|---------------------|-------------------------|
| grp_idx             | Unsigned Integer        |
| end_pos             | 64-bit floating point   |
| coord_type          | String (joint or world) |
| prcn                | 8-bit Unsigned Integer  |
| Vector              | 64-bit floating vector  |

### Conveyor Operations

| API Route                   | Description                              | Sample Payload                                 |
|-----------------------------|------------------------------------------|------------------------------------------------|
| `/group_conv_intercept_def` | Initiates conveyor intercept operation   | grp_idx, cnv_idx, prt_idx, label, drop_z, prcn |
| `/group_conv_descend_def`   | Initiates conveyor descend operation     | grp_idx, cnv_idx, prcn                         |
| `/group_conv_track_def`     | Initiates conveyor tracking              | grp_idx, cnv_idx, prcn                         |
| `/group_conv_ascend_def`    | Initiates conveyor ascend operation      | grp_idx, cnv_idx, prcn                         |


#### Payload Details

| Payload          | Types                  |
|------------------|------------------------|
| cnv_idx          | Unsigned Integer       |
| grp_idx          | Unsigned Integer       |
| prt_idx          | Unsigned Integer       |
| label            | String                 |
| drop_z           | 64-bit Floating Point  |
| prcn             | 8-bit Unsigned Integer |

## Low-level Control

### COE (CANopen over EtherCAT) Operations

| API Route     | Description                   | Sample Payload |
|---------------|-------------------------------|----------------|
| `/coe_wr_u32` | Initiates U32 write operation | slv_idx, index, sub_index, val |

#### Payload Details

| Payload   | Types                   |
|-----------|-------------------------|
| slv_idx   | Unsigned Integer        |
| index     | 16-bit Unsigned Integer |
| sub_index | 8-bit Unsigned Integer  |
| val       | 32-bit Unsigned Integer  |

### CIA402 Operations

| API Route             | Description                                     | Sample Payload   |
|-----------------------|-------------------------------------------------|------------------|
| `/set_cia402_op_mode` | Initiates CIA402 operation mode setting         | slv_idx, op_mode |

#### Payload Details

| Payload   | Fields    | Types       |
|-----------|-------------------------|
| slv_idx   | Unsigned Integer        |
| op_mode   | 8-bit Unsigned Integer  |


## Position Information

| API Route            | Method | Description                                        | Sample Payload  |
|----------------------|--------|----------------------------------------------------|-----------------|
| `/get_group_bgn_pos` | POST   | Initiates group beginning position request         | GroupBgnPosData |
| `/get_group_bgn_pos` | GET    | Checks group beginning position request completion | GroupBgnPosData |

#### Payload Details

| Payload           | Fields    | Types                   |
|-------------------|-----------|-------------------------|
| GroupBgnPosData   | grp_idx   | Unsigned Integer        |
|                   | coord_type| String                  |
|                   | bgn_pos   | 64-bit Floating Vector  |
|                   | done      | Boolean                 |

Note: All endpoints that have POST/GET pairs follow an asynchronous pattern where the operation is initiated with the POST endpoint and its completion can be checked with the GET endpoint.
