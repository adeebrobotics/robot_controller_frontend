import { writable, derived } from 'svelte/store';
import type { Writable } from 'svelte/store';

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
    network_idx?: number;
    direction?: 'straight' | 'curved';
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

export interface CylindricalZ {
    z_min: number;
    z_max: number;
    r_xy_max: number;
}

export type WorldLimitsType = { 'CylindricalZ': CylindricalZ };

export type DeltaType = {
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

export type GantryType = {}

export type GroupType = { 'Delta': DeltaType } | { 'Gantry': GantryType };

export interface Group {
    axs_idx_vec: number[];
    joint_pos_min_vec: number[];
    joint_pos_max_vec: number[];
    pos: number[];
    group_type: GroupType;
    world_limits_type?: WorldLimitsType;
}

export interface Controller {
    ethernet: Ethernet;
    ethercat: Ethercat;
    axes: Axis[];
    groups: Group[];
    cameras: Camera[];
    conveyors: Conveyor[];
    parts: Part[];
}

export type ConfigType = Axis | Group | Camera | Conveyor | Part | {ethernet: Ethernet, ethercat: Ethercat} | Controller;

export enum CfgType {
    AXIS,
    GROUP,
    CAMERA,
    CONVEYOR,
    PART,
    ETHERCAT,
    ETHERNET,
    CONTROLLER,
}

export const sampleController: Controller = {
    "ethernet": {
        "prioritize_usr_space_eth_drv": true
    },
    "ethercat": {
        "esi_file_path": "ESI/",
        "prioritize_esi_config": true,
        "cycle_time": 4000,
        "shift_time": 30
    },
    "axes": [
        {
            "enco_offst": 0,
            "gear_ratio": 50.0,
            "network_idx": 0,
        },
        {
            "enco_offst": 1,
            "gear_ratio": 50
        },
        {
            "enco_offst": 2,
            "gear_ratio": 50
        },
        {
            "enco_offst": 3,
            "gear_ratio": 10
        },
        {
            "enco_offst": 4,
            "gear_ratio": 10
        }
    ],
    "groups": [
        {
            "axs_idx_vec": [0, 1, 2, 3],
            "joint_pos_min_vec": [-45, -45, -45, -91],
            "joint_pos_max_vec": [90, 90, 90, 91],
            "pos": [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
            "world_limits_type": {
                "CylindricalZ": {
                    "z_min": 665.0,
                    "z_max": 820.0,
                    "r_xy_max": 400.0
                }
            },
            "group_type": {
                "Delta": {
                    "base_radius": 255.0,
                    "base_offset": 60.0,
                    "upper_arm_length": 416.92325433,
                    "lower_arm_length": 808.0,
                    "platform_offset": 65.0,
                    "platform_radius": 76.0,
                    "motor_angles": [0.0, 120, 240],
                    "upper_arm_mass": 3.09,
                    "lower_arm_mass": 0.815,
                    "lower_plate_mass": 0.828,
                    "upper_arm_cm_radius": 135.66,
                    "upper_arm_cm_inertia": 88819.45
                }
            }
        },
        {
            "axs_idx_vec": [0, 1, 2, 3],
            "joint_pos_min_vec": [-45, -45, -45, -91],
            "joint_pos_max_vec": [90, 90, 90, 91],
            "pos": [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
            "group_type": {
                "Gantry": {}
            }
        }
    ],
    "cameras": [
        {
            "id": "Basler-23095347",
            "exposure_time": 30000,
            "pixel_size": 3.45,
            "focal_length": 3.5,
            "pos": [0.0, 580.0, -200.0, 35.0, 0.0, 0.0]
        }
    ],
    "conveyors": [
        {
            "width": 300.0,
            "length": 1030.0,
            "cam_idx_vec": [0],
            "pos": [-530.0, -160.0, 665.40, 0.0, 0.0, 0.5]
        }
    ],
    "parts": [
        {
            "width": 54.0,
            "length": 85.6,
            "height": 0.8,
            "mass": 0.0037,
            "inertia_zz": 0.0037,
            "label": "part1",
            "max_linear_error": 1.0
        }
    ]
};

// Create Svelte stores
function createControllerStore() {
    const { subscribe, set, update }: Writable<Controller> = writable(sampleController);

    return {
        subscribe,
        set,
        update,
        updateAxis: (axis: Axis, index: number) => {
            update(state => {
                const newAxes = [...state.axes];
                newAxes[index] = axis;
                return { ...state, axes: newAxes };
            });
        },
        updateGroup: (group: Group, index: number) => {
            update(state => {
                const newGroups = [...state.groups];
                newGroups[index] = group;
                return { ...state, groups: newGroups };
            });
        },
        updateCamera: (camera: Camera, index: number) => {
            update(state => {
                const newCameras = [...state.cameras];
                newCameras[index] = camera;
                return { ...state, cameras: newCameras };
            });
        },
        updateConveyor: (conveyor: Conveyor, index: number) => {
            update(state => {
                const newConveyors = [...state.conveyors];
                newConveyors[index] = conveyor;
                return { ...state, conveyors: newConveyors };
            });
        },
        updatePart: (part: Part, index: number) => {
            update(state => {
                const newParts = [...state.parts];
                newParts[index] = part;
                return { ...state, parts: newParts };
            });
        },
        appendAxis: (axis: Axis) => {
            update(state => ({ ...state, axes: [...state.axes, axis] }));
        },
        appendGroup: (group: Group) => {
            update(state => ({ ...state, groups: [...state.groups, group] }));
        },
        appendCamera: (camera: Camera) => {
            update(state => ({ ...state, cameras: [...state.cameras, camera] }));
        },
        appendConveyor: (conveyor: Conveyor) => {
            update(state => ({ ...state, conveyors: [...state.conveyors, conveyor] }));
        },
        appendPart: (part: Part) => {
            update(state => ({ ...state, parts: [...state.parts, part] }));
        },
        removeLastAxis: () => {
            update(state => ({ ...state, axes: state.axes.slice(0, -1) }));
        },
        removeLastGroup: () => {
            update(state => ({ ...state, groups: state.groups.slice(0, -1) }));
        },
        removeLastCamera: () => {
            update(state => ({ ...state, cameras: state.cameras.slice(0, -1) }));
        },
        removeLastConveyor: () => {
            update(state => ({ ...state, conveyors: state.conveyors.slice(0, -1) }));
        },
        removeLastPart: () => {
            update(state => ({ ...state, parts: state.parts.slice(0, -1) }));
        }
    };
}

export const controller = createControllerStore();
