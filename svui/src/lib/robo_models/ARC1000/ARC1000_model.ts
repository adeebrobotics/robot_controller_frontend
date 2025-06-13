import { Vector3, Quaternion, Group, Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { logger } from '$lib/utils/logger';
import type { RobotModel, RobotState } from '$lib/robo_models/interfaces/robot_model';
import type { ARC1000Position, RobotPosition } from '$lib/robo_models/interfaces/robot_position';
import type { ARC1000PartOrientations } from './ARC1000_types';
import { ARC1000Config, type ARC1000Params } from './ARC1000_config';
import { ARC1000Kinematics } from './ARC1000_kinematics';
import { ARC1000Parts, type ARC1000PartName } from './ARC1000_parts';

/**
 * ARC1000 Robot Model Implementation - Stateless 3D Visualization and Kinematics
 * This class manages 3D visualization and kinematics calculations for the ARC1000 delta robot
 * Position state is managed externally by the store
 */
export class ARC1000RobotModel implements RobotModel {
  readonly modelId = 'ARC1000';
  readonly config = ARC1000Config;
  
  private kinematics = new ARC1000Kinematics(ARC1000Config.params as ARC1000Params);
  
  // 3D visualization properties
  private rootGroup = new Group();
  private partGroups = new Map<ARC1000PartName, Group>();
  private isAssetsLoaded = false;

  // ========== 3D Visualization Methods ==========
  
  async loadAssets(): Promise<void> {
    if (this.isAssetsLoaded) {
      logger.debug('ARC1000 assets already loaded');
      return;
    }

    try {
      await this.load3DParts();
      this.isAssetsLoaded = true;
      logger.info('ARC1000 3D assets loaded successfully');
    } catch (error) {
      logger.error('Failed to load ARC1000 3D assets:', error);
      throw error;
    }
  }

  getObject3D(): Group {
    return this.rootGroup;
  }

  // updateVisuals(position: any): void {
  //   if (!this.isAssetsLoaded) {
  //     return;
  //   }

  //   // Convert raw position data to ARC1000Position format
  //   const arc1000Position = this.validateAndConvertPosition(position);
    
  //   // Apply kinematic state to visual objects directly
  //   this.applyVisualsFromPosition(arc1000Position);
  // }
  
  getPartOrientations(position: any): ARC1000PartOrientations {
    // Convert raw position data to ARC1000Position format
    const arc1000Position = this.validateAndConvertPosition(position);
    
    // Use existing kinematics calculations
    return this.kinematics.getOrientations(
      arc1000Position.jointAngles, 
      new Vector3(...arc1000Position.worldPos), 
      arc1000Position.rz ?? 0
    );
  }
  
  /**
   * Get the default home position for the ARC1000 robot
   */
  getDefaultPosition(): ARC1000Position {
    return {
      jointAngles: [0.0, 0.0, 0.0],     // Home joint angles
      worldPos: [0.0, 0.0, 0.7119],     // Home world position 
      rz: 0.0,                          // Default Z rotation
      timestamp: Date.now()
    };
  }

  getNextSamplePosition(delta?: number): Record<string, any> | null {
    // Predefined sample positions [jointAngles, worldPos]
    const samples = [
      [[0.0,    0.0,       0.0,  0.0], [ 0.0  ,    0.0, .7119,  0.0]],  // Home position
      [[-1.674, -1.674, -1.674,  0.0], [ 0.0  ,    0.0, .7000,  0.0]],  // Slightly lowered
      [[-17.18,  12.50,  33.10,  0.0], [ .2000,  .1000, .7500,  0.0]],  // Moved in XY plane
      [[38.022, 14.69,   -7.34, 90.0], [-.2000, -.1000, .8000, 90.0]]   // Rotated position
    ];

    // Calculate current sample index based on time
    const sampleDuration = 2000; // Duration to show each sample in milliseconds
    const currentTime = Date.now();
    const sampleIndex = Math.floor((currentTime / sampleDuration) % samples.length);
    const currentSample = samples[sampleIndex];

    return {
      jointAngles: currentSample[0],
      worldPos: currentSample[1],
      timestamp: currentTime
    };
  }

  reset(): void {
    // Reset is handled by the kinematics internally when new position is provided
    logger.debug('ARC1000 model reset');
  }

  dispose(): void {
    // Clean up 3D resources
    this.rootGroup.traverse((object: any) => {
      // Dispose geometry
      if (object.geometry && typeof object.geometry.dispose === 'function') {
        object.geometry.dispose();
      }
      
      // Dispose materials
      if (object.material) {
        if (Array.isArray(object.material)) {
          object.material.forEach((mat: any) => {
            if (mat && typeof mat.dispose === 'function') {
              mat.dispose();
            }
          });
        } else if (typeof object.material.dispose === 'function') {
          object.material.dispose();
        }
      }
    });
    
    this.rootGroup.clear();
    this.partGroups.clear();
    this.isAssetsLoaded = false;
  }
  
  // ========== Private Implementation Methods ==========
  
  private async load3DParts(): Promise<void> {
    const loader = new GLTFLoader();
    
    logger.info('Loading ARC1000 3D parts...');
    
    try {
      // Load all parts in parallel for better performance
      const loadPromises = Object.entries(ARC1000Parts.models).map(async ([partName, partModel]) => {
        if (!partModel) {
          logger.warn(`No model configuration found for part: ${partName}`);
          return;
        }

        try {
          // Load the GLB file
          const gltf = await loader.loadAsync(partModel.path);
          const model = gltf.scene.clone();
          
          // Apply transformations
          if (partModel.scale) {
            model.scale.set(...partModel.scale);
          }
          
          // Create a group for this part to allow for kinematic transforms
          const partGroup = new Group();
          partGroup.add(model);
          partGroup.name = partName;
          
          // Apply material properties if defined
          const materialConfig = ARC1000Parts.materials?.[partName as ARC1000PartName];
          if (materialConfig) {
            this.applyMaterialToModel(model, materialConfig);
          }
          
          // Store reference
          this.partGroups.set(partName as ARC1000PartName, partGroup);
          
          // Add to root group
          this.rootGroup.add(partGroup);
          
          logger.debug(`Loaded part: ${partName}`);
          
        } catch (error) {
          logger.error(`Failed to load part ${partName} from ${partModel.path}:`, error);
          // Skip this part and continue with others
        }
      });
      
      // Wait for all parts to load
      await Promise.all(loadPromises);
      
      logger.info(`Successfully loaded ${this.partGroups.size} ARC1000 parts`);
      
    } catch (error) {
      logger.error('Critical error loading ARC1000 parts:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to load ARC1000 3D assets: ${errorMessage}`);
    }
  }
  
  private applyMaterialToModel(model: Object3D, materialConfig: any): void {
    model.traverse((child) => {
      if ('material' in child && child.material) {
        // Apply material properties
        const material = child.material as any;
        
        if (materialConfig.color) {
          material.color?.setHex(materialConfig.color.replace('#', '0x'));
        }
        
        if (typeof materialConfig.metalness === 'number') {
          material.metalness = materialConfig.metalness;
        }
        
        if (typeof materialConfig.roughness === 'number') {
          material.roughness = materialConfig.roughness;
        }
        
        material.needsUpdate = true;
      }
    });
  }
  
  private applyVisualsFromPosition(position: ARC1000Position): void {
    try {
      // Get orientations from kinematics - using existing design
      const orientations = this.kinematics.getOrientations(
        position.jointAngles,
        new Vector3(...position.worldPos),
        position.rz ?? 0  // Default to 0 if rz is not provided
      );
      console.log('applyVisualsFromPosition orientations:', orientations);
      // Handle specific ARC1000 parts following kinematics ground truth
      if (orientations.upperPlate) {
        const baseGroup = this.partGroups.get('base');
        if (baseGroup) {
          baseGroup.position.copy(orientations.upperPlate.o);
          baseGroup.quaternion.copy(orientations.upperPlate.R);
        }
      }
      
      if (orientations.lowerPlate) {
        const platformGroup = this.partGroups.get('platform');
        if (platformGroup) {
          platformGroup.position.copy(orientations.lowerPlate.o);
          platformGroup.quaternion.copy(orientations.lowerPlate.R);
        }
      }
      
      // Apply upper arms
      orientations.upperArms.forEach((armOrientation, index) => {
        const partName = `upperArm${index + 1}` as ARC1000PartName;
        const armGroup = this.partGroups.get(partName);
        
        if (armGroup) {
          armGroup.position.copy(armOrientation.o);
          armGroup.quaternion.copy(armOrientation.R);
        }
      });
      
      // Apply lower arms - FIXED indexing following kinematics ground truth
      // orientations.lowerArms has 6 entries: [1a, 1b, 2a, 2b, 3a, 3b]
      const lowerArmNames: ARC1000PartName[] = [
        'lowerArm1a', 'lowerArm1b', 
        'lowerArm2a', 'lowerArm2b', 
        'lowerArm3a', 'lowerArm3b'
      ];
      
      orientations.lowerArms.forEach((armOrientation, index) => {
        if (index < lowerArmNames.length) {
          const partName = lowerArmNames[index];
        const armGroup = this.partGroups.get(partName);
          
        if (armGroup) {
          armGroup.position.copy(armOrientation.o);
          armGroup.quaternion.copy(armOrientation.R);
          }
        }
      });
      
      // Apply optional RZ parts if present
      if (orientations.upperRz) {
        const upperRzGroup = this.partGroups.get('upperRz');
        if (upperRzGroup) {
          upperRzGroup.position.copy(orientations.upperRz.o);
          upperRzGroup.quaternion.copy(orientations.upperRz.R);
        }
      }
      
      if (orientations.lowerRz) {
        const lowerRzGroup = this.partGroups.get('lowerRz');
        if (lowerRzGroup) {
          lowerRzGroup.position.copy(orientations.lowerRz.o);
          lowerRzGroup.quaternion.copy(orientations.lowerRz.R);
        }
      }
      
    } catch (error) {
      logger.error('Error applying visual updates:', error);
    }
  }

  /**
   * Convert raw motion service data to ARC1000Position format with validation
   */
  private validateAndConvertPosition(rawPosition: any): ARC1000Position {
    // Handle both raw motion service format and standard RobotPosition format
    const worldPos: [number, number, number] = rawPosition.worldPos 
      ? rawPosition.worldPos 
      : [rawPosition.world_pos?.[0] || 0, rawPosition.world_pos?.[1] || 0, rawPosition.world_pos?.[2] || 0];
    
    const jointAngles: number[] = rawPosition.jointAngles 
      ? rawPosition.jointAngles 
      : rawPosition.joint_pos || [0, 0, 0];
    
    const rz: number = rawPosition.rz ?? 0;
    const timestamp: number = rawPosition.timestamp || Date.now();
    
    return {
      worldPos,
      jointAngles,
      rz,
      timestamp
    };
  }
}

/**
 * Create and export a singleton instance for the ARC1000 robot
 */
export const arc1000Model = new ARC1000RobotModel();