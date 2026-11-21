# Controller Configuration Schema

The `Controller` type is the top-level configuration object. It maps to the YAML config file (`app_config.yml`) that the backend reads and writes.

Source: `src/lib/types/controller.types.ts` & Rust backend [`tools::configuration::config::Config`](file:///data/web/Omar/robot_controller_frontend/backend_resources/adeeb_robotics_controller_dummy/src/config.rs)

## Controller

```ts
interface Controller {
  server: Server;
  debug: Debug;
  ethernet: Ethernet;
  ethercat: Ethercat;
  move_params: MoveParams;
  axes: Axis[];
  groups: Group[];
  cameras: Camera[];
  conveyors: Conveyor[];
  containers: Container[];
  parts: Part[];
  cycles: Cycle[];
  version?: string;
  model?: string;  // deprecated, use group.model_name
}
```

## System and Network

### Server

```ts
interface Server {
  ip: [number, number, number, number];  // IPv4 array, e.g. [0, 0, 0, 0]
  port: number;                          // Default: 55000
}
```

### Debug

```ts
interface Debug {
  log_level: number;  // uint8: 0 = quiet, higher = verbose
}
```

### Ethernet

```ts
interface Ethernet {
  interface_name?: string;               // e.g. "eth0"
  prioritize_usr_space_eth_drv: boolean; // default true
}
```

### Ethercat

```ts
interface Ethercat {
  esi_file_path: string;                     // e.g. "ESI/"
  prioritize_esi_config: boolean;            // default true
  dc_sync_mode: "MasterShift" | "SlaveShift";
  cycle_time: number;                        // microseconds (multiples of 250 us required)
  shift_time: number;                        // % of cycle_time
  rx_frame_timeout?: number;                 // microseconds (Linux/macOS only)
}
```

---

## Global Move Parameters (MoveParams)

Limits applied globally to multi-axis trajectory generation and interpolation.

```ts
interface MoveParams {
  rotational: MoveProfile;
  linear: MoveProfile;
}

interface MoveProfile {
  max_vel: number;  // deg/s (rotational) or mm/s (linear)
  max_acc: number;  // deg/s² or mm/s²
  max_dec: number;  // deg/s² or mm/s²
  max_jrk: number;  // deg/s³ or mm/s³
}
```

---

## Hardware Components

### Axis

```ts
interface Axis {
  enco_offst: number;    // encoder zero position offset [tics]
  enco_resol?: number;   // encoder resolution in bits (default 20)
  rated_trq?: number;    // motor rated torque [mN·m] (default 1270)
  gear_ratio: number;    // motor rev / mechanism unit
  slv_idx?: number;      // EtherCAT slave index (None = virtual axis)
  linear?: boolean;      // true = linear [mm], false = rotational [deg]
  min_pos?: number;      // software lower limit [deg or mm]
  max_pos?: number;      // software upper limit [deg or mm]
}
```

### Group

```ts
interface Group {
  axs_idx_vec: number[];          // indices into Controller.axes
  pos: [number, number, number, number, number, number]; // [x, y, z, Rx, Ry, Rz]
  blending?: string;              // trajectory blending algorithm
  group_type: GroupType;          // kinematics model
  world_limits_type?: WorldLimitsType;
  end_eff?: EndEffConfig;         // tooling definition
  model_name?: string;            // 3D GLTF asset folder in UI
  world_type: WorldType;          // "XYZ" | "XYZRz" | "XYZRxyz"
}

type WorldType = "XYZ" | "XYZRz" | "XYZRxyz";

type GroupType =
  | { Delta: DeltaType }
  | { Gantry: GantryType }
  | { SerialDH: SerialDHType };
```

### DeltaType

```ts
interface DeltaType {
  base_radius: number;          // mm
  base_offset: number;          // mm
  upper_arm_length: number;     // mm
  lower_arm_length: number;     // mm
  platform_offset: number;      // mm
  platform_radius: number;      // mm
  motor_angles: [number, number, number];  // degrees
  upper_arm_mass: number;       // kg
  lower_arm_mass: number;       // kg
  lower_plate_mass: number;     // kg
  upper_arm_cm_radius: number;  // mm
  upper_arm_cm_inertia: number; // kg·mm²
}
```

### SerialDHType

```ts
interface SerialDHType {
  theta: number[];  // degrees
  a: number[];      // millimeters
  d: number[];      // millimeters
  alpha: number[];  // degrees
  joint_type: ('Revolute' | 'Prismatic')[];
}
```

### GantryType

```ts
interface GantryType {
  // Gantry-specific configuration
}
```

### WorldLimitsType

```ts
type WorldLimitsType =
  | { CylindricalZ: CylindricalZ };

interface CylindricalZ {
  z_min: number;    // mm
  z_max: number;    // mm
  r_xy_max: number; // mm
}
```

### End-Effector Configuration (EndEffConfig)

```ts
interface EndEffConfig {
  type?: "Suction" | "Gripper";
  engage: DigSignal;
  eject?: DigSignal;
}

interface DigSignal {
  axs_idx: number;  // axis/slave index hosting the bit
  bit_off: number;  // bit offset position
  delay: number;    // actuation delay in seconds
}
```

---

## Perception

### Camera

```ts
interface Camera {
  id: string;               // <Vendor>-<Serial>
  exposure_time: number;    // microseconds
  pixel_size: number;       // micrometers
  focal_length: number;     // millimeters
  pos: [number, number, number, number, number, number];
  fixed_image_path?: string; // mock image for simulation
}
```

### Conveyor

```ts
interface Conveyor {
  width: number;           // mm
  length: number;          // mm
  cam_idx_vec: number[];   // indices into Controller.cameras
  pos: [number, number, number, number, number, number];
  descend_dist: number;    // mm
}
```

### Container

```ts
interface Container {
  width: number;           // mm
  length: number;          // mm
  height: number;          // mm
  width_space: number;     // mm between parts
  length_space: number;    // mm between parts
  cam_idx_vec: number[];   // camera indices
  pos: [number, number, number, number, number, number];
  descend_dist: number;    // mm
}
```

### Part

```ts
interface Part {
  width: number;            // mm
  length: number;           // mm
  height: number;           // mm
  mass: number;             // kg
  inertia_zz: number;       // kg·mm²
  label: string;            // "", "alphabetic", "alphanumeric", or "text"
  max_linear_error: number; // acceptable dimension error margin [%]
}
```

---

## Automation

### Cycle

```ts
interface Cycle {
  grp_idx: number;
  cnv_idx: number;
  cnt_idx: number;
  prt_idx: number;
  prcn: number;                  // precision / velocity percentage (uint8: 1-100)
  cnv_pickup_timeout: number;    // seconds
  cnv_spd?: number;              // mm/s (optional, eliminates camera requirement for dropoff)
  cycle_type: 'CnvToCnt' | 'CntToCnv';
  start_signal: DigSignal;
  done_signal: DigSignal;
}
```

## UI ID Injection

The controller store injects `_ui_id` into each config entity for internal tracking. This field MUST be stripped before sending to the backend.

```ts
// injectUIIds() — adds _ui_id to each entity
// stripUIIds() — removes _ui_id before persistence
```
