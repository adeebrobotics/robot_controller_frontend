import { writable, derived } from 'svelte/store';
import type { Controller, ConfigType, Ethernet, Ethercat, Axis, Camera, Conveyor, Part, Group, DeltaType, GantryType, CylindricalZ, WorldLimitsType } from '../types/controller.types';
import { CfgType } from '../types/controller.types';
import { validateConfig, ValidationError } from '../utils/validation';
import { loadConfiguration, writeConfiguration, getConnectionStatus, type ConfigError } from '../api/config';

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
            "mass": 0.5,
            "inertia_zz": 0.1,
            "label": "sample_part",
            "max_linear_error": 1.0
        }
    ]
};

export const createControllerStore = () => {
    const { subscribe, set, update } = writable<Controller>(sampleController);
    let originalConfig: Controller | null = null;

    return {
        subscribe,
        set: (value: Controller) => {
            try {
                validateConfig(value, CfgType.CONTROLLER);
                set(value);
            } catch (error) {
                if (error instanceof ValidationError) {
                    console.error('Controller validation failed:', error.message);
                    throw error;
                }
                throw new Error('Unexpected error while setting controller');
            }
        },
        update: (updater: (value: Controller) => Controller) => {
            update((current) => {
                const updated = updater(current);
                try {
                    validateConfig(updated, CfgType.CONTROLLER);
                    return updated;
                } catch (error) {
                    if (error instanceof ValidationError) {
                        console.error('Controller validation failed:', error.message);
                        throw error;
                    }
                    throw new Error('Unexpected error while updating controller');
                }
            });
        },
        updateConfig: <T extends ConfigType>(type: CfgType, index: number, value: T) => {
            update((current) => {
                try {
                    validateConfig(value, type);
                    const updated = { ...current };
                    
                    switch (type) {
                        case CfgType.AXIS:
                            updated.axes[index] = value as Axis;
                            break;
                        case CfgType.GROUP:
                            updated.groups[index] = value as Group;
                            break;
                        case CfgType.CAMERA:
                            updated.cameras[index] = value as Camera;
                            break;
                        case CfgType.CONVEYOR:
                            updated.conveyors[index] = value as Conveyor;
                            break;
                        case CfgType.PART:
                            updated.parts[index] = value as Part;
                            break;
                        default:
                            throw new Error(`Cannot update config of type ${type}`);
                    }
                    
                    return updated;
                } catch (error) {
                    if (error instanceof ValidationError) {
                        console.error('Configuration validation failed:', error.message);
                        throw error;
                    }
                    throw new Error('Unexpected error while updating configuration');
                }
            });
        },
        // Server-related methods
        loadFromServer: async () => {
            try {
                const config = await loadConfiguration();
                validateConfig(config, CfgType.CONTROLLER);
                set(config);
                originalConfig = config;
            } catch (error) {
                console.error('Failed to load configuration from server:', error instanceof Error ? error.message : String(error));
                throw error;
            }
        },
        writeToServer: async () => {
            let currentValue: Controller | undefined;
            subscribe(value => { currentValue = value; })();

            if (!currentValue) {
                throw new Error('Failed to get current configuration');
            }

            try {
                await writeConfiguration(currentValue);
                originalConfig = currentValue;
            } catch (error) {
                console.error('Failed to write configuration to server:', error instanceof Error ? error.message : String(error));
                throw error;
            }
        },
        hasChanges: () => {
            if (!originalConfig) return false;
            
            let currentValue: Controller | undefined;
            subscribe(value => { currentValue = value; })();

            if (!currentValue) return false;
            return JSON.stringify(currentValue) !== JSON.stringify(originalConfig);
        },
        checkConnection: async () => {
            return await getConnectionStatus();
        }
    };
};

export const controller = createControllerStore();
