import { Vector3, Quaternion, Group } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { logger } from '$lib/utils/logger';
import type { RobotModel, RobotPosition } from '$lib/robo_models/interfaces/robot_model';
import type { D1000ZPartOrientations } from './D1000Z_types';
import { D1000ZConfig, type D1000ZParams } from './D1000Z_config';
import { D1000ZKinematics } from './D1000Z_kinematics';
import { D1000ZParts, type D1000ZPartName } from './D1000Z_parts';
import type { Object3D } from "three";

/**
 * D1000Z-specific position with rotation
 */
export interface D1000ZPosition extends RobotPosition {
  rz: number;  // Z-axis rotation in degrees (required for D1000Z)
} 

/**
 * D1000Z Robot Model Implementation - Stateless 3D Visualization and Kinematics
 * This class manages 3D visualization and kinematics calculations for the D1000Z delta robot
 * Position state is managed externally by the store
 */
export class D1000ZRobotModel implements RobotModel {
  readonly modelId = 'D1000Z';
  readonly config = D1000ZConfig;
  
  private kinematics = new D1000ZKinematics(D1000ZConfig.params as D1000ZParams);
  
  // 3D visualization properties
  private rootGroup = new Group();
  private partGroups = new Map<D1000ZPartName, Group>();
  private isAssetsLoaded = false;

  // ========== 3D Visualization Methods ==========
  
  async loadAssets(): Promise<void> {
    if (this.isAssetsLoaded) {
      logger.debug('D1000Z assets already loaded');
      return;
    }

    try {
      await this.load3DParts();
      this.isAssetsLoaded = true;
      logger.info('D1000Z 3D assets loaded successfully');
    } catch (error) {
      logger.error('Failed to load D1000Z 3D assets:', error);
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

  //   // Convert raw position data to D1000ZPosition format
  //   const D1000ZPosition = this.validateAndConvertPosition(position);
    
  //   // Apply kinematic state to visual objects directly
  //   this.applyVisualsFromPosition(D1000ZPosition);
  // }
  
  getPartOrientations(position: any): D1000ZPartOrientations {
    // Convert raw position data to D1000ZPosition format
    const D1000ZPosition = this.validateAndConvertPosition(position);
    
    // Use existing kinematics calculations
    return this.kinematics.getOrientations(
      D1000ZPosition.jointAngles, 
      new Vector3(...D1000ZPosition.worldPos), 
      D1000ZPosition.rz
    );
  }
  
  /**
   * Get the default home position for the D1000Z robot
   */
  getDefaultPosition(): D1000ZPosition {
    // TODO: these are in mm beacause the API calls respond in mm, and the Rz is the 4th element.
    return {
      jointAngles: [0.0, 0.0, 0.0, 0.0],     // Home joint angles
      worldPos: [0.0, 0.0, 711.9, 0.0],     // Home world position 
      rz: 0.0,                          // Default Z rotation
      timestamp: Date.now()
    };
  }

  getNextSamplePosition(): D1000ZPosition | null {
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
    logger.debug('D1000Z model reset');
  }

  /**
   * Validate position data for D1000Z robot model
   */
  validatePosition(position: any): boolean {
    if (!position) {
      logger.warn('D1000Z: Invalid position - null or undefined');
      return false;
    }

    // Check for required properties
    if (!position.worldPos || !Array.isArray(position.worldPos) || position.worldPos.length < 3) {
      console.log(position)
      logger.warn('D1000Z: Invalid worldPos - must be array of 3+ numbers');
      return false;
    }

    if (!position.jointAngles || !Array.isArray(position.jointAngles) || position.jointAngles.length < 3) {
      logger.warn('D1000Z: Invalid jointAngles - must be array of 3+ numbers');
      return false;
    }

    // Check for valid numeric values
    if (position.worldPos.some((val: any) => typeof val !== 'number' || isNaN(val))) {
      logger.warn('D1000Z: Invalid worldPos values - must be valid numbers');
      return false;
    }

    if (position.jointAngles.some((val: any) => typeof val !== 'number' || isNaN(val))) {
      logger.warn('D1000Z: Invalid jointAngles values - must be valid numbers');
      return false;
    }

    // D1000Z-specific validation: rz is optional but if present must be a number
    if (position.rz !== undefined && (typeof position.rz !== 'number' || isNaN(position.rz))) {
      logger.warn('D1000Z: Invalid rz value - must be a valid number if provided');
      return false;
    }

    return true;
  }

  /**
   * Extract coordinates from D1000Z worldPos format: [x, y, z, rz]
   * For D1000Z, the API returns worldPos as [x, y, z, rz] where rz is Z-axis rotation
   */
  getCoordinates(position: RobotPosition): {
    x: number; y: number; z: number; rz: number;
  } {
    // For D1000Z: worldPos = [x, y, z, rz]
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
    
    logger.info('Loading D1000Z 3D parts...');
    
    try {
      // Load all parts in parallel for better performance
      const loadPromises = Object.entries(D1000ZParts.models).map(async ([partName, partModel]) => {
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
          const materialConfig = D1000ZParts.materials?.[partName as D1000ZPartName];
          if (materialConfig) {
            this.applyMaterialToModel(model, materialConfig);
          }
          
          // Store reference
          this.partGroups.set(partName as D1000ZPartName, partGroup);
          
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
      
      logger.info(`Successfully loaded ${this.partGroups.size} D1000Z parts`);
      
      // Validate that we loaded at least some parts
      if (this.partGroups.size === 0) {
        throw new Error('No 3D parts were successfully loaded for D1000Z model');
      }
      
    } catch (error) {
      logger.error('Critical error loading D1000Z parts:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to load D1000Z 3D assets: ${errorMessage}`);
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
   * Convert raw motion service data to D1000ZPosition format with validation
   */
  private validateAndConvertPosition(rawPosition: any): D1000ZPosition {
    // Handle both raw motion service format and standard RobotPosition format
    const worldPos: [number, number, number] = rawPosition.worldPos.slice(0, 3)
    const jointAngles: number[] = rawPosition.jointAngles.slice(0, 3);
    const rz: number = rawPosition.rz || rawPosition.worldPos[3]
    const timestamp: number = rawPosition.timestamp || Date.now();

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
 * Create and export a singleton instance for the D1000Z robot
 */
export const D1000ZModel = new D1000ZRobotModel();