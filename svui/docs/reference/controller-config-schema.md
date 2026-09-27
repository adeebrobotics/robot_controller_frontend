# Controller Configuration Schema

The `Controller` type is the top-level configuration object. It maps to the YAML config file the backend reads and writes.

Source: `src/lib/types/controller.types.ts`

## Controller

```ts
interface Controller {
  ethernet: Ethernet;
  ethercat: Ethercat;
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

## Network

### Ethernet

```ts
interface Ethernet {
  interface_name: string;
  prioritize_usr_space_eth_drv: boolean;
}
```

### Ethercat

```ts
interface Ethercat {
  esi_file_path: string;
  prioritize_esi_config: boolean;
  dc_sync_mode: "MasterShift" | "SlaveShift";
  cycle_time: number;        // nanoseconds
  shift_time: number;        // nanoseconds
  rx_frame_timeout: number;  // nanoseconds
  end_eff: "Suction" | "Gripper";
}
```

## Hardware Components

### Axis

```ts
interface Axis {
  enco_offst: number;    // encoder offset
  enco_resol?: number;   // encoder resolution
  gear_ratio: number;
  slv_idx?: number;      // EtherCAT slave index
  linear?: boolean;      // true = prismatic, false = revolute
  min_pos?: number;
  max_pos?: number;
}
```

### Group

```ts
interface Group {
  axs_idx_vec: number[];          // indices into Controller.axes
  pos: [number, number, number, number, number, number];
  blending: BlendingType;
  group_type: GroupType;
  world_limits_type?: WorldLimitsType;
  model_name?: string;
}

type GroupType =
  | { Delta: DeltaType }
  | { Gantry: GantryType }
  | { SerialDH: SerialDHType };
```

### DeltaType

```ts
interface DeltaType {
  base_radius: number;
  base_offset: number;
  upper_arm_length: number;
  lower_arm_length: number;
  platform_offset: number;
  platform_radius: number;
  motor_angles: [number, number, number];  // degrees
  upper_arm_mass: number;
  lower_arm_mass: number;
  lower_plate_mass: number;
  upper_arm_cm_radius: number;
  upper_arm_cm_inertia: number;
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

The robot model identifier is configured on the containing `Group.model_name` field. `group_type` selects the kinematics configuration; model loading uses the group-level identifier and its matching parameter block.

### GantryType

```ts
interface GantryType {
  x_len: number;
  y_len: number;
  z_len: number;
}
```

### WorldLimitsType

```ts
type WorldLimitsType =
  | { CylindricalZ: CylindricalZ }
  | { Cuboid: Cuboid };

interface CylindricalZ {
  z_min: number;
  z_max: number;
  r_xy_max: number;
}

interface Cuboid {
  x_min: number; x_max: number;
  y_min: number; y_max: number;
  z_min: number; z_max: number;
}
```

## Perception

### Camera

```ts
interface Camera {
  id: string;
  exposure_time: number;    // microseconds
  pixel_size: number;       // micrometers
  focal_length: number;     // millimeters
  pos: [number, number, number, number, number, number];
  fixed_image_path?: string;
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
  end_eff_delay?: number;  // seconds
}
```

### Container

```ts
interface Container {
  width: number;       // mm
  length: number;      // mm
  height: number;      // mm
  width_space: number;
  length_space: number;
  cam_idx_vec: number[];
  pos: [number, number, number, number, number, number];
  descend_dist: number;
}
```

### Part

```ts
interface Part {
  width: number;            // mm
  length: number;           // mm
  height: number;           // mm
  mass: number;             // kg
  inertia_zz: number;
  label: string;            // unique identifier
  max_linear_error: number; // mm
}
```

## Automation

### Cycle

```ts
interface Cycle {
  grp_idx: number;
  cnv_idx: number;
  cnt_idx: number;
  prt_idx: number;
  prcn: number;                  // precision percentage
  cnv_pickup_timeout: number;    // seconds
  cnv_spd: number;               // mm/s
  cycle_type: 'CnvToCnt' | 'CntToCnv';
  start_signal: Signal;
  done_signal: Signal;
  world_limits_type?: CycleWorldLimits;
}

interface Signal {
  axs_idx: number;
  bit_off: number;
  delay: number;
}
```

## UI ID Injection

The controller store injects `_ui_id` into each config entity for internal tracking. This field MUST be stripped before sending to the backend.

```ts
// injectUIIds() — adds _ui_id to each entity
// stripUIIds() — removes _ui_id before persistence
```
