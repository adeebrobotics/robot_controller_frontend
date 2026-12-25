import { Group, MeshStandardMaterial, Vector3 } from 'three';
import { logger } from '$lib/utils/logger';
import type { RobotModel, RobotPosition } from '$lib/robo_models/interfaces/robot_model';
import type { RobotConfig } from '$lib/robo_models/interfaces/robot_config';
import type { DeltaPartOrientations } from './delta_types';
import { DeltaConfig, type DeltaParams, isDeltaParams } from './delta_config';
import { DeltaKinematics } from './delta_kinematics';
import { DeltaParts, createDeltaParts } from './delta_parts';
import { loadPartsFromConfig } from '../parts/asset_loader';
import { uiConfig } from '$lib/stores/system/ui-config.svelte';

/**
 * Delta-specific position with rotation
 */
export interface DeltaPosition extends RobotPosition {
  // Delta exposes only Rz, stored in canonical worldPos[5] radians.
} 

export interface DeltaRobotModelOptions {
  useDraco?: boolean;
}

/**
 * Delta Robot Model Implementation - Stateless 3D Visualization and Kinematics
 * This class manages 3D visualization and kinematics calculations for the Delta robot
 * Position state is managed externally by the store
 */
export class DeltaRobotModel implements RobotModel {
  readonly modelId: string;
  readonly config: RobotConfig<DeltaParams>;
  private useDraco: boolean;
  
  private kinematics: DeltaKinematics;
  
  constructor(
    config: RobotConfig<DeltaParams> = DeltaConfig,
    options: DeltaRobotModelOptions = {}
  ) {
    this.config = config;
    this.modelId = config.modelId || 'Adeeb-D1000Z';
    this.useDraco = options.useDraco ?? uiConfig.visualization.useDraco;

    const modelParams = this.config.params.modelParams;
    if (!modelParams || !isDeltaParams(modelParams)) {
      throw new Error('Invalid Delta model configuration: params.modelParams is missing or malformed');
    }

    this.kinematics = new DeltaKinematics(modelParams);
  }

  // 3D visualization properties
  private rootGroup = new Group();
  private partGroups = new Map<string, Group>();
  private isAssetsLoaded = false;
  private lastValidOrientations: DeltaPartOrientations | null = null;
  private hasWarnedAboutInvalidPose = false;

  private static readonly MAX_POSE_DISAGREEMENT_METERS = 0.05;

  // ========== 3D Visualization Methods ==========
  
  async loadAssets(): Promise<void> {
    if (this.isAssetsLoaded) {
      logger.debug('Delta assets already loaded');
      return;
    }

    try {
      // Use dynamic parts factory based on modelId and draco option
      const parts = createDeltaParts(this.modelId, { useDraco: this.useDraco });
      const loaded = await loadPartsFromConfig(parts, { useDraco: this.useDraco });
      this.rootGroup = loaded.rootGroup;
      this.partGroups = loaded.partGroups;

      // The supplied carbon-fiber rod textures render as noisy white flecks
      // on some GPUs/drivers. Use a stable opaque graphite material for the
      // Delta's six lower rods; geometry and all other model materials remain
      // unchanged.
      for (const [partName, partGroup] of this.partGroups) {
        if (!/^lowerArm/i.test(partName)) continue;
        partGroup.traverse((object) => {
          const mesh = object as typeof object & { isMesh?: boolean; material?: unknown };
          if (!mesh.isMesh || !mesh.material) return;
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mesh.material = materials.map(() => new MeshStandardMaterial({
            color: '#252a30',
            metalness: 0.1,
            roughness: 0.62
          }));
          if (Array.isArray(mesh.material) && mesh.material.length === 1) mesh.material = mesh.material[0];
        });
      }

      this.isAssetsLoaded = true;
      logger.info(`Delta 3D assets loaded successfully for ${this.modelId} (draco: ${this.useDraco})`);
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
    const measuredPosition = new Vector3(...DeltaPosition.worldPos);
    const jointDerivedPosition = this.kinematics.getEndEffectorPosition(DeltaPosition.jointAngles);
    const disagreement = measuredPosition.distanceTo(jointDerivedPosition);

    if (disagreement > DeltaRobotModel.MAX_POSE_DISAGREEMENT_METERS) {
      if (!this.hasWarnedAboutInvalidPose) {
        logger.warn(
          `Ignoring inconsistent Delta feedback pose (${(disagreement * 1000).toFixed(0)} mm difference)`
        );
        this.hasWarnedAboutInvalidPose = true;
      }

      return this.lastValidOrientations ?? this.getDefaultOrientations();
    }

    this.hasWarnedAboutInvalidPose = false;

    const orientations = this.kinematics.getOrientations(
      DeltaPosition.jointAngles, 
      measuredPosition,
      DeltaPosition.worldPos[5]
    );
    this.lastValidOrientations = orientations;
    return orientations;
  }
  
  /**
   * Get the default home position for the Delta robot
   */
  getDefaultPosition(): DeltaPosition {
    return {
      jointAngles: [0.0, 0.0, 0.0],
      worldPos: [0.0, 0.0, 711.9, 0.0, 0.0, 0.0],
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
    this.lastValidOrientations = null;
    this.hasWarnedAboutInvalidPose = false;
  }
  
  // ========== Private Implementation Methods ==========
  


  /**
   * Convert raw motion service data to DeltaPosition format with validation
   */
  private validateAndConvertPosition(rawPosition: any): DeltaPosition {
    // Handle both raw motion service format and standard RobotPosition format
    if (!Array.isArray(rawPosition?.worldPos) || rawPosition.worldPos.length < 6 ||
        !Array.isArray(rawPosition?.jointAngles) || rawPosition.jointAngles.length < 3) {
      throw new Error('Delta feedback requires XYZ world position and three joint angles');
    }

    const worldPos: [number, number, number, number, number, number] = rawPosition.worldPos.slice(0, 6)
    const jointAngles: number[] = rawPosition.jointAngles.slice(0, 3);
    const rz: number = worldPos[5];
    const timestamp: number = rawPosition.timestamp || Date.now();

    if (![...worldPos, ...jointAngles, rz].every(Number.isFinite)) {
      throw new Error('Delta feedback contains non-finite position values');
    }

    return {
      worldPos: [worldPos[0]*0.001, worldPos[1]*0.001, worldPos[2]*0.001, worldPos[3], worldPos[4], worldPos[5]],
      jointAngles,
      timestamp
    };
  }

  private getDefaultOrientations(): DeltaPartOrientations {
    const defaultPosition = this.getDefaultPosition();
    const endEffectorPosition = this.kinematics.getEndEffectorPosition(defaultPosition.jointAngles);
    const orientations = this.kinematics.getOrientations(
      defaultPosition.jointAngles,
      endEffectorPosition,
      defaultPosition.worldPos[5]
    );
    this.lastValidOrientations = orientations;
    return orientations;
  }
}
