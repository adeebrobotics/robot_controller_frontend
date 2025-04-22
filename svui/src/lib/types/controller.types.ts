/**
 * Controller Configuration Types
 * These types represent the configuration objects for the robot controller system
 */

// Network Configuration Types
export interface Ethernet {
    /** Prioritize user space ethernet driver */
    prioritize_usr_space_eth_drv: boolean;
}

export interface Ethercat {
    /** Path to the ESI configuration file */
    esi_file_path: string;
    /** Whether to prioritize ESI configuration */
    prioritize_esi_config: boolean;
    /** EtherCAT cycle time in nanoseconds */
    cycle_time: number;
    /** EtherCAT shift time in nanoseconds */
    shift_time: number;
}

// Hardware Component Types
export interface Axis {
    /** Encoder offset value */
    enco_offst: number;
    /** Gear ratio for the axis */
    gear_ratio: number;
    /** Optional network index */
    network_idx?: number;
    /** Optional axis direction */
    direction?: 'straight' | 'curved';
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
}

export interface Part {
    /** Part width in millimeters */
    width: number;
    /** Part length in millimeters */
    length: number;
    /** Part height in millimeters */
    height: number;
    /** Part mass in kilograms */
    mass: number;
    /** Part inertia around Z axis */
    inertia_zz: number;
    /** Part label/identifier */
    label: string;
    /** Maximum allowed linear error in millimeters */
    max_linear_error: number;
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
    // Gantry specific configuration (currently empty in spec)
}

export type WorldLimitsType = {
    'CylindricalZ': CylindricalZ;
};

export type GroupType = {
    'Delta': DeltaType;
} | {
    'Gantry': GantryType;
};

export interface Group {
    /** Array of axis indices used in this group */
    axs_idx_vec: number[];
    /** Minimum joint positions in degrees */
    joint_pos_min_vec: number[];
    /** Maximum joint positions in degrees */
    joint_pos_max_vec: number[];
    /** Group position [x, y, z, rx, ry, rz] */
    pos: [number, number, number, number, number, number];
    /** Group type configuration */
    group_type: GroupType;
    /** Optional world limits configuration */
    world_limits_type?: WorldLimitsType;
}

// Main Controller Type
export interface Controller {
    /** Ethernet configuration */
    ethernet: Ethernet;
    /** EtherCAT configuration */
    ethercat: Ethercat;
    /** Array of axis configurations */
    axes: Axis[];
    /** Array of group configurations */
    groups: Group[];
    /** Array of camera configurations */
    cameras: Camera[];
    /** Array of conveyor configurations */
    conveyors: Conveyor[];
    /** Array of part configurations */
    parts: Part[];
}

export type ConfigType = 
    | Axis 
    | Group 
    | Camera 
    | Conveyor 
    | Part 
    | { ethernet: Ethernet; ethercat: Ethercat }
    | Controller;

export enum CfgType {
    AXIS = 'AXIS',
    GROUP = 'GROUP',
    CAMERA = 'CAMERA',
    CONVEYOR = 'CONVEYOR',
    PART = 'PART',
    ETHERCAT = 'ETHERCAT',
    ETHERNET = 'ETHERNET',
    CONTROLLER = 'CONTROLLER'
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
    return 'width' in config && 'cam_idx_vec' in config;
};

export const isPart = (config: ConfigType): config is Part => {
    return 'width' in config && 'mass' in config && 'inertia_zz' in config;
};

export const isController = (config: ConfigType): config is Controller => {
    return 'ethernet' in config && 'ethercat' in config && 'axes' in config;
};
