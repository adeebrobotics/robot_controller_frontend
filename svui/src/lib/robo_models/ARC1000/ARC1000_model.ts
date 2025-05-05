import { Group, Object3D, Vector3 } from 'three';
import { get } from 'svelte/store';
import { sim3dStore } from '$lib/stores/sim3d';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { RobotModel, RobotState, RobotPartOrientations } from '../interfaces/robot_model';
import type { Orientation } from '../interfaces/orientation';
import { ARC1000Kinematics } from './ARC1000_kinematics';
import { ARC1000Config, type ARC1000Params } from './ARC1000_config';
import { ARC1000Parts, type ARC1000PartName } from './ARC1000_parts';
import type { ARC1000State, ARC1000PartOrientations } from './ARC1000_types';
import { toARC1000State, toARC1000PartOrientations } from './ARC1000_types';

/**
 * Implementation of the ARC1000 Delta Robot model.
 * This class manages the 3D visualization and kinematics of the ARC1000 robot,
 * coordinating between the visual representation and the mathematical model.
 */
export class ARC1000Model implements RobotModel {
    private kinematics: ARC1000Kinematics;
    private rootGroup: Group;
    private loader: GLTFLoader;
    private parts: Record<ARC1000PartName, Object3D>;
    private isLoaded: boolean;
    private currentSampleIndex: number = 0;
    private sampleUpdateTime: number = 0;
    private readonly SAMPLE_UPDATE_INTERVAL: number = 2000; // ms between sample positions

    constructor() {
        this.kinematics = new ARC1000Kinematics(ARC1000Config.params as ARC1000Params);
        this.rootGroup = new Group();
        this.loader = new GLTFLoader();
        this.parts = {} as Record<ARC1000PartName, Object3D>;
        this.isLoaded = false;
    }

    /**
     * Load all 3D model files for the robot parts
     */
    public async loadAssets(): Promise<void> {
        if (this.isLoaded) {
            return;
        }

        try {
            // Load all parts in parallel
            const loadPromises = Object.entries(ARC1000Parts.models)
                .map(async ([name, model]) => {
                    // Skip if model is undefined
                    if (!model) {
                        return;
                    }

                    const gltf = await this.loader.loadAsync(model.path);
                    const object = gltf.scene;

                    // Apply scale if specified
                    if (model.scale) {
                        object.scale.set(...model.scale);
                    }

                    // Apply offset if specified
                    if (model.offset) {
                        object.position.set(...model.offset);
                    }

                    // Apply materials if specified
                    const material = ARC1000Parts.materials?.[name];
                    if (material) {
                        object.traverse((child: any) => {
                            if (child.isMesh) {
                                if (material.color) child.material.color.set(material.color);
                                if (material.metalness !== undefined) child.material.metalness = material.metalness;
                                if (material.roughness !== undefined) child.material.roughness = material.roughness;
                            }
                        });
                    }

                    // Only add valid parts
                    if (this.isValidPartName(name)) {
                        this.parts[name] = object;
                        this.rootGroup.add(object);
                    }
                });

            await Promise.all(loadPromises);
            this.isLoaded = true;

        } catch (error) {
            console.error('Error loading ARC1000 model assets:', error);
            throw new Error('Failed to load ARC1000 model assets');
        }
    }

    /**
     * Type guard to check if a string is a valid ARC1000PartName
     */
    private isValidPartName(name: string): name is ARC1000PartName {
        return name in ARC1000Parts.models;
    }

    /**
     * Get the root Three.js Group containing all robot parts
     */
    public getObject3D(): Group {
        return this.rootGroup;
    }

    /**
     * Update the internal kinematic state based on new joint angles and end effector position
     */
    public updateKinematics(state: RobotState): void {
        // Convert generic RobotState to ARC1000-specific state
        const arc1000State = toARC1000State(state);
        
        // Update the kinematics with the extracted parameters
        this.kinematics.updateState(
            arc1000State.jointAngles,
            arc1000State.endEffectorPosition,
            arc1000State.rzAngle ?? 0
        );
        
        // Note: rzAngle is used in getPartOrientations() when needed for visual updates
    }

    /**
     * Apply the current kinematic state to the visual 3D objects
     */
    public updateVisuals(): void {
        if (!this.isLoaded) {
            return;
        }

        // Get the orientations and convert to ARC1000-specific format
        const genericOrientations = this.getPartOrientations();
        const orientations = toARC1000PartOrientations(genericOrientations);

        // Update base plate
        if (this.parts.base && orientations.upperPlate) {
            this.applyOrientation(this.parts.base, orientations.upperPlate);
        }

        // Update upper arms
        if (orientations.upperArms) {
            orientations.upperArms.forEach((orientation, i) => {
                const partName = `upperArm${i + 1}` as ARC1000PartName;
                if (this.parts[partName]) {
                    this.applyOrientation(this.parts[partName], orientation);
                }
            });
        }

        // Update lower arms
        if (orientations.lowerArms) {
            orientations.lowerArms.forEach((orientation, i) => {
                const armIndex = Math.floor(i / 2) + 1;
                const subArm = i % 2 === 0 ? 'a' : 'b';
                const partName = `lowerArm${armIndex}${subArm}` as ARC1000PartName;
                if (this.parts[partName]) {
                    this.applyOrientation(this.parts[partName], orientation);
                }
            });
        }

        // Update platform
        if (this.parts.platform && orientations.lowerPlate) {
            this.applyOrientation(this.parts.platform, orientations.lowerPlate);
        }

        // Update Rz rods if present
        if (this.parts.upperRz && orientations.upperRz) {
            this.applyOrientation(this.parts.upperRz, orientations.upperRz);
        }
        if (this.parts.lowerRz && orientations.lowerRz) {
            this.applyOrientation(this.parts.lowerRz, orientations.lowerRz);
        }
    }

    /**
     * Get the current orientations of all robot parts
     */
    public getPartOrientations(): RobotPartOrientations {
        const state = get(sim3dStore);
        
        // Convert generic RobotState to ARC1000-specific state
        const arc1000State = toARC1000State(state);
        
        // Get orientations from kinematics with default rzAngle of 0
        const arc1000Orientations = this.kinematics.getOrientations(
            arc1000State.jointAngles,
            arc1000State.endEffectorPosition,
            arc1000State.rzAngle ?? 0
        ) as ARC1000PartOrientations;
        
        // Convert ARC1000-specific orientations to generic format
        return {
            parts: {
                'upperPlate': arc1000Orientations.upperPlate,
                'upperArms': arc1000Orientations.upperArms,
                'lowerArms': arc1000Orientations.lowerArms,
                'lowerPlate': arc1000Orientations.lowerPlate,
                ...(arc1000Orientations.upperRz ? { 'upperRz': arc1000Orientations.upperRz } : {}),
                ...(arc1000Orientations.lowerRz ? { 'lowerRz': arc1000Orientations.lowerRz } : {})
            }
        };
    }

    /**
     * Clean up resources
     */
    public dispose(): void {
        // Remove all objects from the root group
        while (this.rootGroup.children.length > 0) {
            const child = this.rootGroup.children[0];
            this.rootGroup.remove(child);
            if ('geometry' in child) {
                (child as any).geometry?.dispose();
            }
            if ('material' in child) {
                (child as any).material?.dispose();
            }
        }

        // Clear parts reference
        this.parts = {} as Record<ARC1000PartName, Object3D>;
        this.isLoaded = false;
    }

    /**
     * Helper method to apply an orientation to a Three.js Object3D
     */
    private applyOrientation(object: Object3D, orientation: Orientation): void {
        object.position.copy(orientation.o);
        object.quaternion.copy(orientation.R);
    }

    /**
     * Get the default parameters for the ARC1000 model
     * @returns An object containing the default parameters for this model
     */
    public getDefaultParams(): Record<string, any> {
        return {
            jointAngles: ARC1000Config.params.jointAngles,
            endEffectorPosition: this.kinematics.getDefaultEndEffectorPosition(),
            rzAngle: ARC1000Config.params.rzAngle
        };
    }
    
    /**
     * Get the next sample position for simulation mode.
     * This method returns predefined sample positions in a cycle.
     * Sample format: [[jointAngles, rzAngle], [endEffectorPosition, rzAngle]]
     * - First sample: Home position (centered at z=711.9)
     * - Second sample: Slight tilt down (z=700.0)
     * - Third sample: Robot arm moved to first quadrant (x=200, y=100, z=750)
     * - Fourth sample: Robot arm moved to third quadrant with 90° rotation (x=-200, y=-100, z=800)
     * 
     * @param delta Optional time delta since last update (in milliseconds)
     * @returns An object containing the next position data
     */
    public getNextSamplePosition(delta?: number): Record<string, any> | null {
        // Predefined sample positions
        const samples = [
            [[0.0,    0.0,       0.0,  0.0], [ 0.0  ,    0.0, .7119,  0.0]],
            [[-1.674, -1.674, -1.674,  0.0], [ 0.0  ,    0.0, .7000,  0.0]],
            [[-17.18,  12.50,  33.10,  0.0], [ .2000,  .1000, .7500,  0.0]],
            [[38.022, 14.69,   -7.34, 90.0], [-.2000, -.1000, .8000, 90.0]]
        ];
        
        // Check if it's time to update to the next sample
        const currentTime = Date.now();
        if (currentTime - this.sampleUpdateTime >= this.SAMPLE_UPDATE_INTERVAL) {
            this.currentSampleIndex = (this.currentSampleIndex + 1) % samples.length;
            this.sampleUpdateTime = currentTime;
        }
        
        // Get the current sample
        const sample = samples[this.currentSampleIndex];
        const jointAngles = sample[0].slice(0, 3); // Take first 3 values for the delta robot joints
        const rzAngle = sample[0][3];              // 4th value is the rz angle
        
        // Create a Vector3 for end effector position
        const endEffectorPosition = new Vector3(
            sample[1][0], // x
            sample[1][1], // y
            sample[1][2]  // z
        );
        
        // Return the sample position data
        return {
            jointAngles: jointAngles,
            endEffectorPosition: endEffectorPosition,
            rzAngle: rzAngle
        };
    }
}