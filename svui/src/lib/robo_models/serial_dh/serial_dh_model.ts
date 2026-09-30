import { Group, Vector3, Quaternion } from 'three';
import { logger } from '$lib/utils/logger';

import type { RobotModel, RobotPosition, RobotPartOrientations } from '$lib/robo_models/interfaces/robot_model';
import type { RobotConfig } from '$lib/robo_models/interfaces/robot_config';
import { SerialDHParts, createSerialDHParts } from './serial_dh_parts';
import { forwardKinematicsRad, transMatToPos } from './serial_dh_kinematics';
import type { SerialDHParams } from './serial_dh_config';
import { loadPartsFromConfig } from '../parts/asset_loader';

const MAX_ASSET_JOINTS = Object.keys(SerialDHParts.models).filter((name) => name !== 'base').length;

export interface SerialDHRobotModelOptions {
  useDraco?: boolean;
}

export class SerialDHRobotModel implements RobotModel {
  readonly modelId: string;
  readonly config: RobotConfig<SerialDHParams>;
  private useDraco: boolean;

  private rootGroup: Group = new Group();
  private partGroups = new Map<string, Group>();
  private isAssetsLoaded = false;

  constructor(
    config: RobotConfig<SerialDHParams>,
    options: SerialDHRobotModelOptions = {}
  ) {
    this.config = config;
    this.modelId = config.modelId;
    this.useDraco = options.useDraco ?? true;

    const links = config.params.modelParams?.links;
    if (!links?.length) {
      throw new Error('SerialDH model configuration must contain at least one DH link');
    }
    if (links.length > MAX_ASSET_JOINTS) {
      throw new Error(`SerialDH config has ${links.length} joints, but only ${MAX_ASSET_JOINTS} link assets are available`);
    }
  }

  async loadAssets(): Promise<void> {
    if (this.isAssetsLoaded) {
      logger.debug('Serial DH assets already loaded');
      return;
    }

    logger.info(`Loading Serial DH 3D parts for ${this.links.length} joints...`);

    try {
      const jointCount = this.links.length;
      const parts = createSerialDHParts(this.modelId, jointCount, { useDraco: this.useDraco });

      const loaded = await loadPartsFromConfig(
        parts,
        { useDraco: this.useDraco }
      );
      this.rootGroup = loaded.rootGroup;
      this.partGroups = loaded.partGroups;

      // Apply model-specific global rotation (robot is upside down wrt Three.js global frame).
      this.rootGroup.rotation.x = Math.PI;
      this.rootGroup.updateMatrixWorld(true);
      this.isAssetsLoaded = true;
      logger.info(`Serial DH 3D assets loaded successfully for ${this.modelId} (draco: ${this.useDraco})`);
    } catch (error) {
      logger.error('Failed to load Serial DH 3D assets:', error);
      throw error;
    }
  }

  getObject3D(): Group {
    return this.rootGroup;
  }

  getPartOrientations(position: RobotPosition): RobotPartOrientations {
    if (position.jointAngles.length !== this.links.length) {
      throw new Error(`Expected ${this.links.length} joint positions, got ${position.jointAngles.length}`);
    }

    const jointAnglesRad = position.jointAngles.map(degreesToRadians);
    const frames = forwardKinematicsRad(jointAnglesRad, this.links);
    const orientations: RobotPartOrientations = {
      base: { o: new Vector3(), R: new Quaternion() }
    };

    for (let i = 0; i < this.links.length; i++) {
      const frame = frames[i + 1];
      orientations[`link${i + 1}`] = {
        o: new Vector3().setFromMatrixPosition(frame),
        R: new Quaternion().setFromRotationMatrix(frame)
      };
    }

    return orientations;
  }

  getDefaultPosition(): RobotPosition {
    const jointAngles = Array(this.links.length).fill(0);
    const endEffector = forwardKinematicsRad(jointAngles, this.links)[this.links.length];
    const pose = transMatToPos(endEffector);

    return {
      jointAngles,
      worldPos: [
        pose[0] * 1000,
        pose[1] * 1000,
        pose[2] * 1000,
        radiansToDegrees(pose[3]),
        radiansToDegrees(pose[4]),
        radiansToDegrees(pose[5])
      ],
      timestamp: Date.now()
    };
  }

  dispose(): void {
    this.rootGroup.traverse((object: any) => {
      if (object.geometry?.dispose) object.geometry.dispose();
      if (!object.material) return;

      if (Array.isArray(object.material)) {
        object.material.forEach((material: any) => material?.dispose?.());
      } else {
        object.material.dispose?.();
      }
    });

    this.rootGroup.clear();
    this.partGroups.clear();
    this.isAssetsLoaded = false;
  }

  private get links() {
    return this.config.params.modelParams!.links;
  }
}

function degreesToRadians(degrees: number): number {
  return degrees * Math.PI / 180;
}

function radiansToDegrees(radians: number): number {
  return radians * 180 / Math.PI;
}
