/**
 * Robot Configuration Types
 * These types represent the configuration objects for the robot controller system
 */

// Network Configuration Types
export interface Ethernet {
    /** Network interface name, or null when no interface is configured */
    interface_name: string | null;
    /** Prioritize user space ethernet driver */
    prioritize_usr_space_eth_drv: boolean;
}

export interface Ethercat {
    /** Path to the ESI configuration file */
    esi_file_path: string;
    /** Whether to prioritize ESI configuration */
    prioritize_esi_config: boolean;
    /** DC sync mode */
     dc_sync_mode: "MasterShift" | "SlaveShift";
    /** EtherCAT cycle time in nanoseconds */
    cycle_time: number;
    /** EtherCAT shift time in nanoseconds */
    shift_time: number;
    /** RX frame timeout in microseconds, or null when unsupported */
    rx_frame_timeout: number | null;
}

// Hardware Component Types
export interface Axis {
    /** Encoder offset value */
    enco_offst: number;
    /** Encoder resolution (optional) */
    enco_resol?: number;
    /** Rated torque in mN.m (optional) */
    rated_trq?: number;
    /** Gear ratio for the axis */
    gear_ratio: number;
    /** Slave index */
    slv_idx?: number;
    /** Network index */
    network_idx?: number;
    /** Whether the axis is linear (optional) */
    linear?: boolean;
    /** Minimum position limit (optional) */
    min_pos?: number;
    /** Maximum position limit (optional) */
    max_pos?: number;
}

export interface Camera {
    /** Unique camera identifier */
    id: string;
    /** Camera exposure time in microseconds */
    exposure_time: number;
    /** Camera pixel size in micrometers */
    pixel_size: number;
    /** Camera focal length in millimeters */
    focal_length: number;
    /** Camera position [x, y, z, rx, ry, rz] */
    pos: [number, number, number, number, number, number];
    /** Path to fixed test image */
    fixed_image_path?: string;
}

export interface Conveyor {
    /** Conveyor width in millimeters */
    width: number;
    /** Conveyor length in millimeters */
    length: number;
    /** Array of camera indices used for this conveyor */
    cam_idx_vec: number[];
    /** Conveyor position [x, y, z, rx, ry, rz] */
    pos: [number, number, number, number, number, number];
    /** Descend distance in millimeters */
    descend_dist: number;
}

export interface Container {
    /** Container width in millimeters */
    width: number;
    /** Container length in millimeters */
    length: number;
    /** Container height in millimeters */
    height: number;
    /** Container width_space in millimeters */
    width_space: number;
    /** Container length_space in millimeters */
    length_space: number;
    /** Array of camera indices used for this container */
    cam_idx_vec: number[];
    /** Container position [x, y, z, rx, ry, rz] */
    pos: [number, number, number, number, number, number];
    /** Descend distance in millimeters */
    descend_dist: number;
}

/** Fixed GLB asset placed in a digital-twin workspace/project. */
export interface WorkspaceModel {
    id: string;
    /** Public URL/path to a fixed GLB asset. */
    path: string;
    /** Position in mm and XYZ Euler rotation in degrees. */
    pos: [number, number, number, number, number, number];
    scale?: [number, number, number];
}

export type PartType = 'Rectangular' | 'Bottle' | 'Irregular';

export interface Part {
    /** Part width in millimeters */
    width: number;
    /** Part length in millimeters */
    length: number;
    /** Part height in millimeters */
    height: number;
    /** Part mass in kilograms */
    mass: number;
    /** Part inertia around Z axis in kg*mm^2 */
    inertia_zz: number;
    /** Part label mode used for orientation detection */
    label: string;
    /** Maximum allowed linear error in percent */
    max_linear_error: number;
    /** Object geometry type (optional) */
    part_type?: PartType;
    /** Enable lower-contrast object detection (optional) */
    low_contrast?: boolean;
}

/** Represents an I/O signal definition */
export interface Signal {
  /** Axis index that owns the signal */
  axs_idx: number;
  /** Bit offset for the signal */
  bit_off: number;
  /** Delay in seconds before/after activation */
  delay: number;
}

/** Represents a cycle configuration entry */
export interface Cycle {
  /** Group index */
  grp_idx: number;
  /** Conveyor index */
  cnv_idx: number;
  /** Container index */
  cnt_idx: number;
  /** Part index */
  prt_idx: number;
  /** Precision percentage */
  prcn: number;
  /** Conveyor pickup timeout in seconds */
  cnv_pickup_timeout: number;
  /** Conveyor speed in mm/s, or null when no fixed speed is configured */
  cnv_spd: number | null;
  /** Type of cycle (e.g., CnvToCnt, CntToCnv, etc.) */
  cycle_type: CycleType | 'CnvToCnt' | 'CntToCnv';
  /** Start signal definition */
  start_signal: Signal;
  /** Done signal definition */
  done_signal: Signal;
  /** World limits type */
  world_limits_type?: CycleWorldLimits;
}

/** World limits configuration per cycle type */
export interface CycleWorldLimits {
  CnvToCnt?: WorldLimitsType;
  CntToCnv?: WorldLimitsType;
}

/** Cycle types enum for better type safety */
export enum CycleType {
  CNV_TO_CNT = 'CnvToCnt',
  CNT_TO_CNV = 'CntToCnv'
}

// Robot Types
export interface CylindricalZ {
    /** Minimum Z coordinate in millimeters */
    z_min: number;
    /** Maximum Z coordinate in millimeters */
    z_max: number;
    /** Maximum XY radius in millimeters */
    r_xy_max: number;
}

export interface DeltaType {
    /** Base radius in millimeters */
    base_radius: number;
    /** Base offset in millimeters */
    base_offset: number;
    /** Upper arm length in millimeters */
    upper_arm_length: number;
    /** Lower arm length in millimeters */
    lower_arm_length: number;
    /** Platform offset in millimeters */
    platform_offset: number;
    /** Platform radius in millimeters */
    platform_radius: number;
    /** Motor angles in degrees [motor1, motor2, motor3] */
    motor_angles: [number, number, number];
    /** Upper arm mass in kilograms */
    upper_arm_mass: number;
    /** Lower arm mass in kilograms */
    lower_arm_mass: number;
    /** Lower plate mass in kilograms */
    lower_plate_mass: number;
    /** Upper arm center of mass radius in millimeters */
    upper_arm_cm_radius: number;
    /** Upper arm center of mass inertia */
    upper_arm_cm_inertia: number;
}

export interface GantryType {
    // Gantry specific configuration
    /** X-axis length in millimeters */
    x_len: number;
    /** Y-axis length in millimeters */
    y_len: number;
    /** Z-axis length in millimeters */
    z_len: number;
    /** Global controller axis index used as the gantry spindle (optional). */
    spindle_axis_idx?: number;
}
export type JointType = 'Revolute' | 'Prismatic';
export interface SerialDHType {
    /** DH joint offsets in degrees */
    theta: number[];
    /** DH link lengths in millimeters */
    a: number[];
    /** DH link offsets in millimeters */
    d: number[];
    /** DH link twists in degrees */
    alpha: number[];
    /** Type of each joint (e.g., Revolute, Prismatic, etc.) */
    joint_type: JointType[];
}

export interface Cuboid {
    /** Minimum X coordinate in millimeters */
    x_min: number;
    /** Maximum X coordinate in millimeters */
    x_max: number;
    /** Minimum Y coordinate in millimeters */
    y_min: number;
    /** Maximum Y coordinate in millimeters */
    y_max: number;
    /** Minimum Z coordinate in millimeters */
    z_min: number;
    /** Maximum Z coordinate in millimeters */
    z_max: number;
}

export type WorldLimitsType = {
    'CylindricalZ': CylindricalZ;
} | {
    'Cuboid': Cuboid;
};

export type GroupType = {
    'Delta': DeltaType;
} | {
    'Gantry': GantryType;
}
  | { 'SerialDH': SerialDHType;
};


export type EndEffectorType = "Suction" | "Gripper";
 
/** Represents an I/O signal for engaging/releasing an end-effector */
export interface EndEffectorSignal {
  /** Axis index that owns the signal */
  axs_idx: number;
  /** Bit offset for the signal */
  bit_off: number;
  /** Delay in seconds before/after activation */
  delay: number;
}
 
export interface EndEffector {
  /** Type of end-effector */
  type: EndEffectorType;
  /** Engaging digital signal */
  engage: EndEffectorSignal;
  /** Optional ejecting digital signal */
  eject?: EndEffectorSignal;
}

/** Blending mode enum for robot group trajectories */
export enum BlendingMode {
    NONE = 'none',
    EMPTY = '',
    QUINTIC = 'quintic',
    CUBIC = 'cubic',
    LINEAR = 'linear'
}

/** Blending type union */
export type BlendingType = 'quintic' | 'cubic' | 'linear' | 'none' | '' | BlendingMode;

/** World Type Enum: Cartesian command and feedback coordinate system */
export type WorldType = 'XYZ' | 'XYZRz' | 'XYZRxyz';

export interface Group {
    /** Array of axis indices used in this group */
    axs_idx_vec: number[];
    /** Group position [x, y, z, rx, ry, rz] */
    pos: [number, number, number, number, number, number];
    /** Blending type, or null when no blending is configured */
    blending: BlendingType | null;
    /** Group type configuration */
    group_type: GroupType;
    /** Coordinate system used for world position command and feedback */
    world_type: WorldType;
    /** Optional world limits configuration */
    world_limits_type?: WorldLimitsType;
    /** Optional end‑effector configuration */
    end_eff?: EndEffector;
    /** Robot model name for this group */
    model_name?: string;
}



export interface ServerConfigBlock {
    ip: [number, number, number, number];
    port: number;
}

export interface DebugConfigBlock {
    log_level: number;
}

export interface MoveProfile {
    max_vel: number;
    max_acc: number;
    max_dec: number;
    max_jrk: number;
}

export interface MoveParams {
    rotational: MoveProfile;
    linear: MoveProfile;
}

// Complete robot configuration
export interface Config {
    /** Server network host configuration */
    server?: ServerConfigBlock;
    /** Debug log configuration */
    debug?: DebugConfigBlock;
    /** Ethernet configuration */
    ethernet: Ethernet;
    /** EtherCAT configuration */
    ethercat: Ethercat;
    /** Trajectory move parameters */
    move_params?: MoveParams;
    /** Array of axis configurations */
    axes: Axis[];
    /** Array of group configurations */
    groups: Group[];
    /** Array of camera configurations */
    cameras: Camera[];
    /** Array of conveyor configurations */
    conveyors: Conveyor[];
    /** Array of container configurations */
    containers: Container[];
    /** Fixed GLB assets composing the digital-twin workspace. */
    workspace_models?: WorkspaceModel[];
    /** Array of part configurations */
    parts: Part[];
    /** Array of cycle configurations */
    cycles: Cycle[];
    /** Optional configuration version */
    version?: string;
    /** Optional deprecated model property (for backward compatibility) */
    model?: string;
}

export type ConfigType =
    | Axis
    | Group
    | Camera
    | Conveyor
    | Container
    | Part
    | Cycle
    | Ethernet
    | Ethercat
    | Config;

export enum CfgType {
    AXIS = 'axis',
    GROUP = 'group',
    CAMERA = 'camera',
    CONVEYOR = 'conveyor',
    CONTAINER = 'container',
    PART = 'part',
    CYCLE = 'cycle',
    ETHERCAT = 'ethercat',
    ETHERNET = 'ethernet',
    CONFIG = 'config',
    Delta = 'DELTA',
    Gantry = 'GANTRY',
    SerialDH = 'SERIAL_DH'
}

// Type Guards
export const isAxis = (config: ConfigType): config is Axis => {
    return 'enco_offst' in config && 'gear_ratio' in config;
};

export const isGroup = (config: ConfigType): config is Group => {
    return 'axs_idx_vec' in config && 'group_type' in config;
};

export const isCamera = (config: ConfigType): config is Camera => {
    return 'exposure_time' in config && 'pixel_size' in config;
};

export const isConveyor = (config: ConfigType): config is Conveyor => {
    return 'width' in config && 'cam_idx_vec' in config && !('height' in config);
};

export const isContainer = (config: ConfigType): config is Container => {
    return 'width' in config && 'cam_idx_vec' in config && 'height' in config;
};

export const isPart = (config: ConfigType): config is Part => {
    return 'width' in config && 'mass' in config && 'inertia_zz' in config;
};

export const isCycle = (config: ConfigType): config is Cycle => {
  return 'grp_idx' in config && 'cycle_type' in config &&
         (config.cycle_type === 'CnvToCnt' || config.cycle_type === 'CntToCnv');
}

export const isConfig = (config: ConfigType): config is Config => {
    return 'ethernet' in config && 'ethercat' in config && 'axes' in config;
};

export const isEthernet = (config: ConfigType): config is Ethernet => {
    return (
        typeof config === 'object' &&
        config !== null &&
        'interface_name' in config &&
        'prioritize_usr_space_eth_drv' in config
    );
};

export const isEthercat = (config: ConfigType): config is Ethercat => {
    return (
        typeof config === 'object' &&
        config !== null &&
        'esi_file_path' in config &&
        'prioritize_esi_config' in config &&
        'cycle_time' in config &&
        'shift_time' in config &&
        'rx_frame_timeout' in config
    );
};

export const validateConfig = (config: ConfigType, section: CfgType): boolean => {
    switch (section) {
        case CfgType.ETHERNET:
            return isEthernet(config);
        case CfgType.ETHERCAT:
            return isEthercat(config);
        case CfgType.AXIS:
            return isAxis(config);
        case CfgType.GROUP:
            return isGroup(config);
        case CfgType.CAMERA:
            return isCamera(config);
        case CfgType.CONVEYOR:
            return isConveyor(config);
        case CfgType.CONTAINER:
            return isContainer(config);
        case CfgType.PART:
            return isPart(config);
        case CfgType.CYCLE:
            return isCycle(config);
        case CfgType.CONFIG:
            return isConfig(config);
        default:
            return false;
    }
};
