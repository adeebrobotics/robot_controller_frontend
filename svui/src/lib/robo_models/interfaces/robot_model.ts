import { Group, Vector3, Quaternion } from 'three';
import type { RobotConfig } from './robot_config';
import type { Orientation } from './orientation';
import type { RobotPosition } from './robot_position';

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
    
    // ========== 3D Visualization ==========
    loadAssets(): Promise<void>;
    getObject3D(): Group;
    getPartOrientations(position: any): RobotPartOrientations;  // Accept any format, model validates
    
    // ========== Simulation ==========
    getDefaultPosition(): RobotPosition;
    getNextSamplePosition(delta?: number): Record<string, any> | null;
    
    // ========== Lifecycle ==========
    dispose(): void;
}