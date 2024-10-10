// Define interfaces for the nested structures
export interface Ethernet {
    prioritize_usr_space_eth_drv: boolean;
}

export interface Ethercat {
    esi_file_path: string;
    prioritize_esi_config: boolean;
    cycle_time: number;
    shift_time: number;
}

export interface Axis {
    enco_offst: number;
    gear_ratio: number;
    network_idx?: number; // Optional field
}

export interface Camera {
    id: string;
    exposure_time: number;
    pixel_size: number;
    focal_length: number;
    pos: number[];
}

export interface Conveyor {
    width: number;
    length: number;
    cam_idx_vec: number[];
    pos: number[];
}

export interface Part {
    width: number;
    length: number;
    height: number;
    mass: number;
    inertia_zz: number;
    label: string;
    max_linear_error: number;
}

// Define the WorldLimitsType interface
export interface WorldLimitsType {
    z_min: number;
    z_max: number;
    r_xy_max: number;
}

// Define the GroupType interface
export type GroupType = 
    | {
        type: 'Delta';
        base_radius: number;
        base_offset: number;
        upper_arm_length: number;
        lower_arm_length: number;
        platform_offset: number;
        platform_radius: number;
        motor_angles: number[];
        upper_arm_mass: number;
        lower_arm_mass: number;
        lower_plate_mass: number;
        upper_arm_cm_radius: number;
        upper_arm_cm_inertia: number;
    }
    | {
        type: 'Gantry';
    };

// Define the Group interface
export interface Group {
    axs_idx_vec: number[];
    joint_pos_min_vec: number[];
    joint_pos_max_vec: number[];
    pos: number[];
    world_limits_type?: WorldLimitsType; // Optional field
    group_type?: GroupType; // Updated to use the GroupType interface
}

// Main Controller interface
export interface Controller {
    ethernet: Ethernet;
    ethercat: Ethercat;
    axes: Axis[];
    groups: Group[];
    cameras: Camera[];
    conveyors: Conveyor[];
    parts: Part[];
}
