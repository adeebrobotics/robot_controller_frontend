import { Vector3, Quaternion, Group, Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { logger } from '$lib/utils/logger';
import type { RobotModel, RobotPosition } from '$lib/robo_models/interfaces/robot_model';
import type { ARC1000PartOrientations } from './ARC1000_types';
import { ARC1000Config, type ARC1000Params } from './ARC1000_config';
import { ARC1000Kinematics } from './ARC1000_kinematics';
import { ARC1000Parts, type ARC1000PartName } from './ARC1000_parts';


/**
 * ARC1000-specific position with rotation
 */
export interface ARC1000Position extends RobotPosition {
  rz: number;  // Z-axis rotation in degrees (required for ARC1000)
} 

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
      arc1000Position.rz
    );
  }
  
  /**
   * Get the default home position for the ARC1000 robot
   */
  getDefaultPosition(): ARC1000Position {
    // TODO: these are in mm beacause the API calls respond in mm, and the Rz is the 4th element.
    return {
      jointAngles: [0.0, 0.0, 0.0, 0.0],     // Home joint angles
      worldPos: [0.0, 0.0, 711.9, 0.0],     // Home world position 
      rz: 0.0,                          // Default Z rotation
      timestamp: Date.now()
    };
  }

  getNextSamplePosition(): ARC1000Position | null {
    // Predefined sample positions [jointAngles, worldPos]
    // TODO: needs to change? to mm?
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
      worldPos: currentSample[1].slice(0, 3) as [number, number, number],
      rz: currentSample[1][3],
      timestamp: currentTime
    };
  }

  reset(): void {
    // Reset is handled by the kinematics internally when new position is provided
    logger.debug('ARC1000 model reset');
  }

  /**
   * Validate position data for ARC1000 robot model
   */
  validatePosition(position: any): boolean {
    if (!position) {
      logger.warn('ARC1000: Invalid position - null or undefined');
      return false;
    }

    // Check for required properties
    if (!position.worldPos || !Array.isArray(position.worldPos) || position.worldPos.length < 3) {
      console.log(position)
      logger.warn('ARC1000: Invalid worldPos - must be array of 3+ numbers');
      return false;
    }

    if (!position.jointAngles || !Array.isArray(position.jointAngles) || position.jointAngles.length < 3) {
      logger.warn('ARC1000: Invalid jointAngles - must be array of 3+ numbers');
      return false;
    }

    // Check for valid numeric values
    if (position.worldPos.some((val: any) => typeof val !== 'number' || isNaN(val))) {
      logger.warn('ARC1000: Invalid worldPos values - must be valid numbers');
      return false;
    }

    if (position.jointAngles.some((val: any) => typeof val !== 'number' || isNaN(val))) {
      logger.warn('ARC1000: Invalid jointAngles values - must be valid numbers');
      return false;
    }

    // ARC1000-specific validation: rz is optional but if present must be a number
    if (position.rz !== undefined && (typeof position.rz !== 'number' || isNaN(position.rz))) {
      logger.warn('ARC1000: Invalid rz value - must be a valid number if provided');
      return false;
    }

    return true;
  }

  /**
   * Extract coordinates from ARC1000 worldPos format: [x, y, z, rz]
   * For ARC1000, the API returns worldPos as [x, y, z, rz] where rz is Z-axis rotation
   */
  getCoordinates(position: RobotPosition): {
    x: number; y: number; z: number; rz: number;
  } {
    // For ARC1000: worldPos = [x, y, z, rz]
    const [x = 0, y = 0, z = 0, rz = 0] = position.worldPos;
    
    return { x, y, z, rz };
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
          logger.debug(`Loading part ${partName} from path: ${partModel.path}`);
          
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
          
          logger.debug(`Successfully loaded part: ${partName}`);
          
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : String(error);
          logger.error(`Failed to load part ${partName} from ${partModel.path}: ${errorMsg}`);
          logger.error('Full error details:', error);
          // Re-throw to fail fast and provide better debugging info
          throw new Error(`Failed to load 3D part '${partName}': ${errorMsg}`);
        }
      });
      
      // Wait for all parts to load
      await Promise.all(loadPromises);
      
      logger.info(`Successfully loaded ${this.partGroups.size} ARC1000 parts`);
      
      // Validate that we loaded at least some parts
      if (this.partGroups.size === 0) {
        throw new Error('No 3D parts were successfully loaded for ARC1000 model');
      }
      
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

  /**
   * Convert raw motion service data to ARC1000Position format with validation
   */
  private validateAndConvertPosition(rawPosition: any): ARC1000Position {
    // Handle both raw motion service format and standard RobotPosition format
    const worldPos: [number, number, number] = rawPosition.worldPos.slice(0, 3)
    const jointAngles: number[] = rawPosition.jointAngles.slice(0, 3);
    const rz: number = rawPosition.rz || rawPosition.worldPos[3]
    const timestamp: number = rawPosition.timestamp || Date.now();

    console.log(rawPosition)


    const degToRad = 1.0 //Math.PI / 180;
    return {
      worldPos: [worldPos[0]*0.001, worldPos[1]*0.001, worldPos[2]*0.001],
      jointAngles: [jointAngles[0]*degToRad, jointAngles[1]*degToRad, jointAngles[2]*degToRad],
      rz: rz*degToRad,
      timestamp
    };
  }
}

/**
 * Create and export a singleton instance for the ARC1000 robot
 */
export const arc1000Model = new ARC1000RobotModel();