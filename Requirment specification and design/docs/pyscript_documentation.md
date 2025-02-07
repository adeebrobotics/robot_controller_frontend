# PyScript API Documentation
Version: 1.0.0
Last Updated: 2025-01-15

This document describes the PyScript API functions available for robot control. These functions are asynchronous wrappers around the backend REST API endpoints.

## Configuration

| Function | Parameters | Description | Return Value |
|----------|------------|-------------|--------------|
| `get_config()` | None | Retrieves the current configuration from the server | JSON configuration object or error status |
| `set_config(config)` | `config`: Configuration object | Updates the server configuration | JSON response or error status |

## Initialization

| Function | Parameters | Description |
|----------|------------|-------------|
| `init_network()` | None | Initializes the network connection |
| `init_axes()` | None | Initializes all axes |
| `req_preop()` | None | Requests pre-operational mode |
| `req_op()` | None | Requests operational mode |

## Servo Control

| Function | Parameters | Description |
|----------|------------|-------------|
| `axis_servo_on(axs_idx)` | `axs_idx`: Index of the axis | Turns on servo for specified axis |
| `axis_servo_off(axs_idx)` | `axs_idx`: Index of the axis | Turns off servo for specified axis |
| `group_servo_on(grp_idx)` | `grp_idx`: Index of the group | Turns on servo for specified group |
| `group_servo_off(grp_idx)` | `grp_idx`: Index of the group | Turns off servo for specified group |

## Motion Control

| Function | Parameters | Description |
|----------|------------|-------------|
| `axis_move_vel_def(axs_idx, cnv_spd_rad_per_sec, prcn)` | `axs_idx`: Index of the axis<br>`cnv_spd_rad_per_sec`: Velocity in rad/s<br>`prcn`: Precision | Moves axis at specified velocity |
| `group_move_pos_def(grp_idx, home_joint_pos, coord_type, prcn)` | `grp_idx`: Index of the group<br>`home_joint_pos`: Target position<br>`coord_type`: CoordType (Joint/World)<br>`prcn`: Precision | Moves group to specified position |
| `group_wait_motion_done(grp_idx)` | `grp_idx`: Index of the group | Waits for group motion to complete |
| `get_group_bgn_pos(grp_idx, coord_type)` | `grp_idx`: Index of the group<br>`coord_type`: CoordType (Joint/World) | Gets the beginning position of a group |

## Conveyor Operations

| Function | Parameters | Description |
|----------|------------|-------------|
| `set_conv_spd(cnv_idx, cnv_spd)` | `cnv_idx`: Index of conveyor<br>`cnv_spd`: Speed value | Sets conveyor speed |
| `group_conv_intercept_def(grp_idx, cnv_idx, prt_idx, label, drop_rz, prcn)` | `grp_idx`: Index of group<br>`cnv_idx`: Index of conveyor<br>`prt_idx`: Part index<br>`label`: Part label<br>`drop_rz`: Drop rotation Z<br>`prcn`: Precision | Initiates conveyor interception |
| `group_conv_descend_def(grp_idx, cnv_idx, prt_idx)` | `grp_idx`: Index of group<br>`cnv_idx`: Index of conveyor<br>`prt_idx`: Part index | Initiates descent to conveyor |
| `group_conv_track_def(grp_idx, cnv_idx, prt_idx)` | `grp_idx`: Index of group<br>`cnv_idx`: Index of conveyor<br>`prt_idx`: Part index | Initiates tracking on conveyor |
| `group_conv_ascend_def(grp_idx, cnv_idx, prt_idx)` | `grp_idx`: Index of group<br>`cnv_idx`: Index of conveyor<br>`prt_idx`: Part index | Initiates ascent from conveyor |

## Low-level Control

| Function | Parameters | Description |
|----------|------------|-------------|
| `get_number_of_slaves()` | None | Returns the number of connected slave devices |
| `set_cia402_op_mode(slv_idx, op_mode)` | `slv_idx`: Index of slave<br>`op_mode`: Operation mode | Sets CIA402 operation mode |
| `coe_wr_u32(slv_idx, index, sub_index, val)` | `slv_idx`: Index of slave<br>`index`: Object index<br>`sub_index`: Object subindex<br>`val`: Value to write | Writes 32-bit value to CANopen object |

## Constants and Types

### CoordType
An enumeration for coordinate system types:
```python
class CoordType:
    Joint = 0  # Joint space coordinates
    World = 1  # World space coordinates
```

## Error Handling
All functions include error handling and will print exceptions to the console. Functions that communicate with the server use the `req_and_poll_res` helper function which:
1. Sends the initial request
2. Polls for completion
3. Returns the result or raises an exception if the operation fails

## Server Configuration
The API communicates with a server at `http://127.0.0.1:5000` by default. All functions are asynchronous and should be called with `await`.

## Example Usage
```python
# Initialize the system
await init_network()
await init_axes()
await req_op()

# Turn on servos for group 0
await group_servo_on(0)

# Move to a position in joint space
await group_move_pos_def(0, [0, 0, 0, 0, 0, 0], CoordType.Joint, 8)
await group_wait_motion_done(0)

# Turn off servos
await group_servo_off(0)
```
