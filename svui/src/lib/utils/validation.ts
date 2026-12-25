import type { 
    Config, Axis, Group, Camera, Conveyor, Container, Part, Signal, Cycle,
    Ethernet, Ethercat, DeltaType, GantryType, SerialDHType, ConfigType, EndEffector,  EndEffectorType
} from '../types/config.types';
import { CfgType, isAxis, isGroup, isCamera, isConveyor, isContainer, isPart, isCycle, isConfig } from '../types/config.types';

export class ValidationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'ValidationError';
    }
}

const validateArray = (arr: unknown[], type: string): void => {
    if (!Array.isArray(arr)) {
        throw new ValidationError(`Expected ${type} to be an array`);
    }
};

const validateNumber = (value: unknown, field: string): void => {
    if (typeof value !== 'number' || isNaN(value)) {
        throw new ValidationError(`${field} must be a valid number`);
    }
};

const validateString = (value: unknown, field: string): void => {
    if (typeof value !== 'string') {
        throw new ValidationError(`${field} must be a string`);
    }
};

const validateBoolean = (value: unknown, field: string): void => {
    if (typeof value !== 'boolean') {
        throw new ValidationError(`${field} must be a boolean`);
    }
};

export const validateEthernet = (ethernet: Ethernet): void => {
    validateBoolean(ethernet.prioritize_usr_space_eth_drv, 'prioritize_usr_space_eth_drv');
};


export const validateEthercat = (ethercat: Ethercat): void => {
    validateString(ethercat.esi_file_path, 'esi_file_path');
    validateBoolean(ethercat.prioritize_esi_config, 'prioritize_esi_config');

    validateString(ethercat.dc_sync_mode, 'dc_sync_mode');
   
    if (!['MasterShift', 'SlaveShift'].includes(ethercat.dc_sync_mode)) {
        throw new ValidationError('dc_sync_mode must be either "MasterShift" or "SlaveShift"');
    }
    

    validateNumber(ethercat.cycle_time, 'cycle_time');
    validateNumber(ethercat.shift_time, 'shift_time');

    if (ethercat.rx_frame_timeout !== undefined && ethercat.rx_frame_timeout !== null) {
        validateNumber(ethercat.rx_frame_timeout, 'rx_frame_timeout');
    }
};

export const validateAxis = (axis: Axis): void => {
    validateNumber(axis.enco_offst, 'enco_offst');
    validateNumber(axis.gear_ratio, 'gear_ratio');
};

export const validateCamera = (camera: Camera): void => {
    validateString(camera.id, 'id');
    
    // Validate ID format: alphanumeric and hyphens only
    if (!/^[a-zA-Z0-9-]+$/.test(camera.id)) {
        throw new ValidationError('camera ID must contain only alphanumeric characters and hyphens');
    }
    
    validateNumber(camera.exposure_time, 'exposure_time');
    validateNumber(camera.pixel_size, 'pixel_size');
    validateNumber(camera.focal_length, 'focal_length');
    
    if (!Array.isArray(camera.pos) || camera.pos.length !== 6) {
        throw new ValidationError('camera position must be an array of 6 numbers');
    }
    camera.pos.forEach((val, idx) => validateNumber(val, `pos[${idx}]`));
};

export const validateConveyor = (conveyor: Conveyor): void => {
    validateNumber(conveyor.width, 'width');
    validateNumber(conveyor.length, 'length');
    validateArray(conveyor.cam_idx_vec, 'cam_idx_vec');
    conveyor.cam_idx_vec.forEach((idx, i) => validateNumber(idx, `cam_idx_vec[${i}]`));
    
    if (!Array.isArray(conveyor.pos) || conveyor.pos.length !== 6) {
        throw new ValidationError('conveyor position must be an array of 6 numbers');
    }
    conveyor.pos.forEach((val, idx) => validateNumber(val, `pos[${idx}]`));
};

export const validateContainer = (container: Container): void => {
    validateNumber(container.width, 'width');
    validateNumber(container.length, 'length');
    validateNumber(container.height, 'height');
    container.cam_idx_vec.forEach((idx, i) => validateNumber(idx, `cam_idx_vec[${i}]`));

    if (!Array.isArray(container.pos) || container.pos.length !== 6) {
        throw new ValidationError('container position must be an array of 6 numbers');
    }
    container.pos.forEach((val, idx) => validateNumber(val, `pos[${idx}]`));
};
                   
export const validatePart = (part: Part): void => {
    validateNumber(part.width, 'width');
    validateNumber(part.length, 'length');
    validateNumber(part.height, 'height');
    validateNumber(part.mass, 'mass');
    validateNumber(part.inertia_zz, 'inertia_zz');
    validateString(part.label, 'label');
    validateNumber(part.max_linear_error, 'max_linear_error');
};

export const validateCycle = (cycle: Cycle): void => {
  // Basic numeric fields
  validateNumber(cycle.grp_idx, 'grp_idx');
  validateNumber(cycle.cnv_idx, 'cnv_idx');
  validateNumber(cycle.cnt_idx, 'cnt_idx');
  validateNumber(cycle.prt_idx, 'prt_idx');
  validateNumber(cycle.prcn, 'prcn');
  validateNumber(cycle.cnv_pickup_timeout, 'cnv_pickup_timeout');
  if (cycle.cnv_spd !== null) {
    validateNumber(cycle.cnv_spd, 'cnv_spd');
  }

  // String field
  validateString(cycle.cycle_type, 'cycle_type');

    const validateSignal = (signal: Signal, field: string): void => {
  if (typeof signal !== 'object' || signal === null) {
    throw new ValidationError(`${field} must be an object`);
  }

  validateNumber(signal.axs_idx, `${field}.axs_idx`);
  validateNumber(signal.bit_off, `${field}.bit_off`);
  validateNumber(signal.delay, `${field}.delay`);
};
  // Validate start_signal
  if (!cycle.start_signal)
    throw new ValidationError('cycle.start_signal is missing');
  validateSignal(cycle.start_signal, 'start_signal');

  // Validate done_signal
  if (!cycle.done_signal)
    throw new ValidationError('cycle.done_signal is missing');
  validateSignal(cycle.done_signal, 'done_signal');

 
};


const validateDeltaType = (delta: DeltaType): void => {
    validateNumber(delta.base_radius, 'base_radius');
    validateNumber(delta.base_offset, 'base_offset');
    validateNumber(delta.upper_arm_length, 'upper_arm_length');
    validateNumber(delta.lower_arm_length, 'lower_arm_length');
    validateNumber(delta.platform_offset, 'platform_offset');
    validateNumber(delta.platform_radius, 'platform_radius');
    
    if (!Array.isArray(delta.motor_angles) || delta.motor_angles.length !== 3) {
        throw new ValidationError('motor_angles must be an array of 3 numbers');
    }
    delta.motor_angles.forEach((angle, idx) => validateNumber(angle, `motor_angles[${idx}]`));
    
    validateNumber(delta.upper_arm_mass, 'upper_arm_mass');
    validateNumber(delta.lower_arm_mass, 'lower_arm_mass');
    validateNumber(delta.lower_plate_mass, 'lower_plate_mass');
    validateNumber(delta.upper_arm_cm_radius, 'upper_arm_cm_radius');
    validateNumber(delta.upper_arm_cm_inertia, 'upper_arm_cm_inertia');
};
const validateGantryType = (gantry: GantryType): void => {
    for (const key of ['x_len', 'y_len', 'z_len'] as const) {
        if (gantry[key] !== undefined) validateNumber(gantry[key], key);
    }
    if (gantry.spindle_axis_idx !== undefined) {
        if (!Number.isInteger(gantry.spindle_axis_idx) || gantry.spindle_axis_idx < 0) {
            throw new ValidationError('spindle_axis_idx must be a non-negative integer');
        }
    }
};

const validateSerialDHType = (serialDH: SerialDHType): void => {
    
    validateArray(serialDH.theta, 'theta');
    validateArray(serialDH.d, 'd');
    validateArray(serialDH.a, 'a');
    validateArray(serialDH.alpha, 'alpha');

    
    const len = serialDH.theta.length;
    if (![serialDH.d.length, serialDH.a.length, serialDH.alpha.length].every(l => l === len)) {
        throw new ValidationError('All DH parameter arrays must have the same length');
    }

    
    serialDH.theta.forEach((val, i) => validateNumber(val, `theta[${i}]`));
    serialDH.d.forEach((val, i) => validateNumber(val, `d[${i}]`));
    serialDH.a.forEach((val, i) => validateNumber(val, `a[${i}]`));
    serialDH.alpha.forEach((val, i) => validateNumber(val, `alpha[${i}]`));

    
    if (serialDH.joint_type) {
        validateArray(serialDH.joint_type, 'joint_type');
        serialDH.joint_type.forEach((jt, i) => validateString(jt, `joint_type[${i}]`));
    }
};

const validateEndEffectorSignal = (sig: unknown, field: string): void => {
    if (sig === undefined) return; // optional field
 
    if (typeof sig !== 'object' || sig === null) {
        throw new ValidationError(`${field} must be an object`);
    }
 
    const s = sig as Record<string, unknown>;
    validateNumber(s.axs_idx, `${field}.axs_idx`);
    validateNumber(s.bit_off, `${field}.bit_off`);
    validateNumber(s.delay, `${field}.delay`);
};
 
export const validateEndEffector = (eff: any, prefix = "end_eff"): void => {
    if (!eff) return; // optional
    if (typeof eff !== "object") throw new ValidationError(`${prefix} must be an object`);
 
    // FIX: backend data (e.g. Rust/serde Option<EndEffectorType>) can
    // serialize an *unset* type as an explicit `null` rather than omitting
    // the key entirely, so `end_eff` itself is a real object but
    // `end_eff.type` is `null`. Treat null/undefined here as "not
    // configured yet" and default it, instead of throwing — this also
    // covers groups that were never opened in the GroupsConfig editor UI
    // (where the earlier normalization in $effect would have caught it).
    if (eff.type === null || eff.type === undefined) {
        eff.type = "Suction";
    }
 
    // FIX: normalize the type before comparing so legacy/mismatched-casing
    // values (e.g. "suction", "GRIPPER", " Suction ") from older saved data
    // don't fail validation. We still store/require the canonical casing
    // ("Suction" | "Gripper") — this only affects how we *check* it.
    const rawType = typeof eff.type === "string" ? eff.type.trim() : eff.type;
    const normalized = ["Suction", "Gripper"].find(
        (valid) => typeof rawType === "string" && rawType.toLowerCase() === valid.toLowerCase()
    );
 
    if (!normalized) {
        // FIX: only a genuinely unrecognized value reaches this error now
        // (null/undefined are handled above), and it reports the actual
        // offending value for easier debugging.
        throw new ValidationError(
            `${prefix}.type must be either "Suction" or "Gripper" (received: ${JSON.stringify(eff.type)})`
        );
    }
 
    // FIX: write back the canonical casing so downstream code/UI always
    // sees "Suction" | "Gripper" exactly, regardless of how it came in.
    eff.type = normalized;
 
    validateEndEffectorSignal(eff.engage, `${prefix}.engage`);
    if (eff.eject !== undefined && eff.eject !== null) {
        validateEndEffectorSignal(eff.eject, `${prefix}.eject`);
    }
};
      
export const validateGroup = (group: Group): void => {
    validateArray(group.axs_idx_vec, 'axs_idx_vec');
    group.axs_idx_vec.forEach((idx, i) => validateNumber(idx, `axs_idx_vec[${i}]`));

    if (!Array.isArray(group.pos) || group.pos.length !== 6) {
        throw new ValidationError('group position must be an array of 6 numbers');
    }
    group.pos.forEach((val, idx) => validateNumber(val, `pos[${idx}]`));
    
    /* NEW: validate end‑effector if present */  
    validateEndEffector(group.end_eff);

    if (group.world_type !== undefined && group.world_type !== null) {
        const raw = String(group.world_type).replace(/^!/, '').trim();
        if (!['XYZ', 'XYZRz', 'XYZRxyz'].includes(raw)) {
            throw new ValidationError(`Invalid world_type: ${group.world_type}. Must be XYZ, XYZRz, or XYZRxyz`);
        }
    }
 
    if ('Delta' in group.group_type) {
    validateDeltaType(group.group_type.Delta);
} else if ('Gantry' in group.group_type) {
    validateGantryType(group.group_type.Gantry);
    const spindleAxisIndex = group.group_type.Gantry.spindle_axis_idx;
    if (spindleAxisIndex !== undefined && !group.axs_idx_vec.includes(spindleAxisIndex)) {
        throw new ValidationError(`Gantry spindle axis ${spindleAxisIndex} must be included in axs_idx_vec`);
    }
} else if ('SerialDH' in group.group_type) {
    validateSerialDHType(group.group_type.SerialDH);
} else {
    throw new ValidationError('Invalid group type');
}
};

export const validateRootConfig = (config: Config): void => {
    validateEthernet(config.ethernet);
    validateEthercat(config.ethercat);
    
    validateArray(config.axes, 'axes');
    config.axes.forEach((axis, i) => validateAxis(axis));
    
    validateArray(config.groups, 'groups');
    config.groups.forEach((group, i) => validateGroup(group));
    
    validateArray(config.cameras, 'cameras');
    config.cameras.forEach((camera, i) => validateCamera(camera));
    
    validateArray(config.conveyors, 'conveyors');
    config.conveyors.forEach((conveyor, i) => validateConveyor(conveyor));
    
    validateArray(config.containers, 'containers');
    config.containers.forEach((container, i) => validateContainer(container));

    if (config.workspace_models !== undefined) {
        validateArray(config.workspace_models, 'workspace_models');
        config.workspace_models.forEach((model, index) => {
            validateString(model.id, `workspace_models[${index}].id`);
            validateString(model.path, `workspace_models[${index}].path`);
            if (!Array.isArray(model.pos) || model.pos.length !== 6 || !model.pos.every(Number.isFinite)) {
                throw new ValidationError(`workspace_models[${index}].pos must contain 6 finite numbers`);
            }
            if (model.scale && (!Array.isArray(model.scale) || model.scale.length !== 3 || !model.scale.every(Number.isFinite))) {
                throw new ValidationError(`workspace_models[${index}].scale must contain 3 finite numbers`);
            }
        });
    }

    validateArray(config.parts, 'parts');
    config.parts.forEach((part, i) => validatePart(part));

    validateArray(config.cycles, 'cycles');
    config.cycles.forEach((cycle, i) => validateCycle(cycle));
};

export const validateConfig = (config: ConfigType, type: CfgType): void => {
    switch (type) {
        case CfgType.AXIS:
            if (!isAxis(config)) throw new ValidationError('Invalid Axis configuration');
            validateAxis(config);
            break;
        case CfgType.GROUP:
            if (!isGroup(config)) throw new ValidationError('Invalid Group configuration');
            validateGroup(config);
            break;
        case CfgType.CAMERA:
            if (!isCamera(config)) throw new ValidationError('Invalid Camera configuration');
            validateCamera(config);
            break;
        case CfgType.CONVEYOR:
            if (!isConveyor(config)) throw new ValidationError('Invalid Conveyor configuration');
            validateConveyor(config);
            break;
        case CfgType.CONTAINER:
            if (!isContainer(config)) throw new ValidationError('Invalid Container configuration');
            validateContainer(config);
            break;
        case CfgType.PART:
            if (!isPart(config)) throw new ValidationError('Invalid Part configuration');
            validatePart(config);
            break;
        case CfgType.CYCLE:
            if (!isCycle(config)) throw new ValidationError('Invalid Cycle configuration');
            validateCycle(config);
            break;
        case CfgType.CONFIG:
            if (!isConfig(config)) throw new ValidationError('Invalid configuration');
            validateRootConfig(config);
            break;
        default:
            throw new ValidationError(`Unknown configuration type: ${type}`);
    }
};
