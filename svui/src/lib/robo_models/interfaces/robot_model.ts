import { Group } from 'three';
import type { RobotConfig } from './robot_config';
import type { Orientation } from './orientation';

/**
 * Base robot position interface
 */
export interface RobotPosition {
  worldPos: number[];  // [x, y, z] in mm
  jointAngles: number[];               // Joint angles in degrees
  timestamp: number;                  // Optional Z-axis rotation in degrees (for models that support it)
}

/**
 * Simplified robot state for tracking current robot status
 */
export interface RobotState {
  position: RobotPosition;
  kinematics: Record<string, any>;  // Model-specific kinematic parameters
  timestamp: number;
}

/**
 * Base interface for part orientations that any robot model can provide
 * Direct mapping of part names to their orientations
 */
export interface RobotPartOrientations {
  [partName: string]: Orientation | Orientation[] | undefined;
}

/**
 * Stateless robot model interface - position is managed externally
 */
export interface RobotModel {
    // ========== Model Information ==========
    readonly modelId: string;
    readonly config: RobotConfig;
    
    // ========== State Management ==========
    reset(): void;
    
    // ========== Position Validation ==========
    validatePosition(position: any): boolean;  // Model-specific position validation
    
    // ========== Position Processing ==========
    /**
     * Extract coordinates from worldPos array based on model-specific structure
     * @param position - Robot position with model-specific worldPos format
     * @returns Coordinate object with x, y, z and optional rotation values
     */
    getCoordinates(position: RobotPosition): {
        x: number;
        y: number; 
        z: number;
        rz?: number;
        rx?: number;
        ry?: number;
    };
    
    // ========== 3D Visualization ==========
    loadAssets(): Promise<void>;
    getObject3D(): Group;
    getPartOrientations(position: any): RobotPartOrientations;  // Accept any format, model validates
    
    // ========== Simulation ==========
    getDefaultPosition(): RobotPosition;
    getNextSamplePosition(): Record<string, any> | null;
    
    // ========== Lifecycle ==========
    dispose(): void;
}