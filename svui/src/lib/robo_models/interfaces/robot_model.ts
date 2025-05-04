import { Group, Vector3, Quaternion } from 'three';
import type { RobotConfig } from './robot_config';
import type { RobotParts } from './robot_parts';
import type { Orientation } from './orientation';

/**
 * Generic robot state interface that can accommodate any robot model's parameters
 * This interface is designed to be model-agnostic, primarily relying on the modelParams approach
 */
export interface RobotState {
    // Generic parameter structure that holds all model-specific parameters
    modelParams: Record<string, any>;
    
    // Optional common field that might be useful for type checking or debugging
    modelType?: string;
}

/**
 * Structure for robot part orientations
 * This is a generic interface that can be extended by specific robot models
 */
export interface RobotPartOrientations {
    // Generic map of part names to their orientations
    parts: Record<string, Orientation | Orientation[]>;
}

/**
 * Base interface for all robot models in the 3D simulation.
 * Defines the contract that specific robot implementations (like ARC1000) must fulfill.
 *
 * Coordinate System Convention:
 * Robot models should define geometry and kinematics assuming a Y-up coordinate system
 * where +X is forward, +Y is up, and +Z is to the right based on the right-hand rule.
 * This convention is used internally by all robot model implementations, but will be
 * transformed to the Three.js scene's coordinate system by the renderer.
 */
export interface RobotModel {
    /**
     * Load all 3D assets (GLB/GLTF files) required for this robot model.
     * Should be called before the model is used in the scene.
     */
    loadAssets(): Promise<void>;

    /**
     * Get the root Three.js Group containing all visual parts of the robot.
     * This Group will be added to the scene by the renderer.
     */
    getObject3D(): Group;

    /**
     * Update the internal kinematic state based on the model parameters.
     * This calculates new orientations but does not apply them to the visual objects.
     * @param state New robot state with model-specific parameters
     *
     * The state can contain either:
     * 1. Legacy properties (jointAngles, endEffectorPosition, etc.)
     * 2. A modelParams object with all parameters in a generic structure
     * 3. Both, in which case modelParams takes precedence
     */
    updateKinematics(state: RobotState): void;

    /**
     * Apply the current internal kinematic state to the visual Three.js objects.
     * Called by the renderer in the render loop after kinematic updates.
     */
    updateVisuals(): void;

    /**
     * Get the current orientations of all robot parts.
     * Useful for debugging or external analysis.
     */
    getPartOrientations(): RobotPartOrientations;

    /**
     * Get the default parameters for this robot model.
     * Used during initialization to set up the initial state.
     * @returns An object containing the default parameters for this model
     */
    getDefaultParams(): Record<string, any>;

    /**
     * Clean up any resources (geometries, materials, textures) used by this model.
     * Should be called when the model is no longer needed.
     */
    dispose(): void;
    
    /**
     * Get the next sample position for simulation mode.
     * This method is called by the sim3d store when in simulation mode to get the next position data.
     * @param delta Optional time delta since last update (in milliseconds)
     * @returns An object containing the next position data (jointAngles, endEffectorPosition, etc.)
     */
    getNextSamplePosition(delta?: number): Record<string, any> | null;
}

/**
 * Abstract base class providing some common functionality for robot models.
 * Specific robot implementations can extend this instead of implementing the interface directly.
 */
export abstract class BaseRobotModel implements RobotModel {
    protected config: RobotConfig;
    protected parts: RobotParts;
    protected rootGroup: Group;
    protected isLoaded: boolean = false;

    constructor(config: RobotConfig, parts: RobotParts) {
        this.config = config;
        this.parts = parts;
        this.rootGroup = new Group();
    }

    abstract loadAssets(): Promise<void>;
    abstract updateKinematics(state: RobotState): void;
    abstract updateVisuals(): void;
    abstract getPartOrientations(): RobotPartOrientations;
    abstract getDefaultParams(): Record<string, any>;
    
    /**
     * Default implementation of getNextSamplePosition that returns null.
     * Derived classes should override this if they support simulation mode.
     */
    getNextSamplePosition(delta?: number): Record<string, any> | null {
        return null;
    }

    getObject3D(): Group {
        return this.rootGroup;
    }

    dispose(): void {
        // Derived classes should override this to properly dispose of their specific resources
        this.rootGroup.clear();
    }
}