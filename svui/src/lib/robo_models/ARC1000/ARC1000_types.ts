import { Vector3 } from 'three';
import type { RobotState, RobotPartOrientations } from '../interfaces/robot_model';
import type { Orientation } from '../interfaces/orientation';

/**
 * ARC1000-specific robot state interface that extends the generic RobotState
 * Adds specific properties for the ARC1000 delta robot model
 */
export interface ARC1000State extends RobotState {
    // ARC1000-specific properties
    jointAngles: number[];  // Array of joint angles in degrees
    endEffectorPosition: Vector3;  // End effector position in world coordinates
    rzAngle?: number;  // Optional rotation around Z axis
}

/**
 * ARC1000-specific part orientations interface that extends the generic RobotPartOrientations
 * Adds specific part properties for the ARC1000 delta robot model
 */
export interface ARC1000PartOrientations extends RobotPartOrientations {
    // ARC1000-specific part orientations
    upperPlate: Orientation;
    upperArms: Orientation[];
    lowerArms: Orientation[];
    lowerPlate: Orientation;
    upperRz?: Orientation;
    lowerRz?: Orientation;
}

/**
 * Helper function to convert a generic RobotState to an ARC1000State
 * Extracts ARC1000-specific properties from modelParams
 */
export function toARC1000State(state: RobotState | any): ARC1000State {
    const modelParams = state.modelParams || {};
    
    return {
        modelParams: state.modelParams || {},
        modelType: state.modelType || 'ARC1000',
        jointAngles: modelParams.jointAngles || [],
        endEffectorPosition: modelParams.endEffectorPosition || new Vector3(),
        rzAngle: modelParams.rzAngle
    };
}

/**
 * Helper function to convert an ARC1000PartOrientations to a generic RobotPartOrientations
 * Maps specific part properties to the generic parts record
 */
export function toGenericPartOrientations(orientations: ARC1000PartOrientations): RobotPartOrientations {
    const parts: Record<string, Orientation | Orientation[]> = {
        'upperPlate': orientations.upperPlate,
        'upperArms': orientations.upperArms,
        'lowerArms': orientations.lowerArms,
        'lowerPlate': orientations.lowerPlate
    };
    
    if (orientations.upperRz) {
        parts['upperRz'] = orientations.upperRz;
    }
    
    if (orientations.lowerRz) {
        parts['lowerRz'] = orientations.lowerRz;
    }
    
    return { parts };
}

/**
 * Helper function to convert a generic RobotPartOrientations to an ARC1000PartOrientations
 * Extracts ARC1000-specific part properties from the generic parts record
 */
export function toARC1000PartOrientations(orientations: RobotPartOrientations): ARC1000PartOrientations {
    const parts = orientations.parts || {};
    
    return {
        parts,
        upperPlate: parts['upperPlate'] as Orientation,
        upperArms: parts['upperArms'] as Orientation[],
        lowerArms: parts['lowerArms'] as Orientation[],
        lowerPlate: parts['lowerPlate'] as Orientation,
        upperRz: parts['upperRz'] as Orientation | undefined,
        lowerRz: parts['lowerRz'] as Orientation | undefined
    };
}