import { Vector3, Quaternion, Group } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { logger } from '$lib/utils/logger';
import type { RobotModel, RobotPosition } from '$lib/robo_models/interfaces/robot_model';
import type { RobotConfig } from '$lib/robo_models/interfaces/robot_config';
import type { DeltaPartOrientations } from './delta_types';
import { DeltaConfig, type DeltaParams, isDeltaParams } from './delta_config';
import { DeltaKinematics } from './delta_kinematics';
import { DeltaParts, type DeltaPartName } from './delta_parts';
import type { Object3D } from "three";

/**
 * Delta-specific position with rotation
 */
export interface DeltaPosition extends RobotPosition {
  rz: number;  // Z-axis rotation in degrees (required for Delta)
} 

/**
 * Delta Robot Model Implementation - Stateless 3D Visualization and Kinematics
 * This class manages 3D visualization and kinematics calculations for the Delta robot
 * Position state is managed externally by the store
 */
export class DeltaRobotModel implements RobotModel {
  readonly modelId = 'Adeeb-D1000Z';
  readonly config: RobotConfig<DeltaParams>;
  
  private kinematics: DeltaKinematics;
  
  constructor(config: RobotConfig<DeltaParams> = DeltaConfig) {
    this.config = config;

    const modelParams = this.config.params.modelParams;
    if (!modelParams || !isDeltaParams(modelParams)) {
      throw new Error('Invalid Delta model configuration: params.modelParams is missing or malformed');
    }

    this.kinematics = new DeltaKinematics(modelParams);
  }

  // 3D visualization properties
  private rootGroup = new Group();
  private partGroups = new Map<DeltaPartName, Group>();
  private isAssetsLoaded = false;

  // ========== 3D Visualization Methods ==========
  
  async loadAssets(): Promise<void> {
    if (this.isAssetsLoaded) {
      logger.debug('Delta assets already loaded');
      return;
    }

    try {
      await this.load3DParts();
      this.isAssetsLoaded = true;
      logger.info('Delta 3D assets loaded successfully');
    } catch (error) {
      logger.error('Failed to load Delta 3D assets:', error);
      throw error;
    }
  }

  getObject3D(): Group {
    return this.rootGroup;
  }
  
  getPartOrientations(position: any): DeltaPartOrientations {
    // Convert raw position data to DeltaPosition format
    const DeltaPosition = this.validateAndConvertPosition(position);
    
    // Use existing kinematics calculations
    return this.kinematics.getOrientations(
      DeltaPosition.jointAngles, 
      new Vector3(...DeltaPosition.worldPos), 
      DeltaPosition.rz
    );
  }
  
  /**
   * Get the default home position for the Delta robot
   */
  getDefaultPosition(): DeltaPosition {
    // TODO: these are in mm beacause the API calls respond in mm, and the Rz is the 4th element.
    return {
      jointAngles: [0.0, 0.0, 0.0, 0.0],     // Home joint angles
      worldPos: [0.0, 0.0, 711.9, 0.0],     // Home world position 
      rz: 0.0,                          // Default Z rotation
      timestamp: Date.now()
    };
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
    
    logger.info('Loading Delta 3D parts...');
    
    try {
      // Load all parts in parallel for better performance
      const loadPromises = Object.entries(DeltaParts.models).map(async ([partName, partModel]) => {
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
          const materialConfig = DeltaParts.materials?.[partName as DeltaPartName];
          if (materialConfig) {
            this.applyMaterialToModel(model, materialConfig);
          }
          
          // Store reference
          this.partGroups.set(partName as DeltaPartName, partGroup);
          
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
      
      logger.info(`Successfully loaded ${this.partGroups.size} Delta parts`);
      
      // Validate that we loaded at least some parts
      if (this.partGroups.size === 0) {
        throw new Error('No 3D parts were successfully loaded for Delta model');
      }
      
    } catch (error) {
      logger.error('Critical error loading Delta parts:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to load Delta 3D assets: ${errorMessage}`);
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
   * Convert raw motion service data to DeltaPosition format with validation
   */
  private validateAndConvertPosition(rawPosition: any): DeltaPosition {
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
