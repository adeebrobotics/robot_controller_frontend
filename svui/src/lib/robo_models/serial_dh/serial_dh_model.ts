import { Group, Vector3, Quaternion, MeshStandardMaterial } from 'three';
import { logger } from '$lib/utils/logger';

import type { RobotModel, RobotPosition, RobotPartOrientations } from '$lib/robo_models/interfaces/robot_model';
import type { RobotConfig } from '$lib/robo_models/interfaces/robot_config';
import { createSerialDHParts } from './serial_dh_parts';
import { forwardKinematicsRad, transMatToPos } from './serial_dh_kinematics';
import type { SerialDHParams } from './serial_dh_config';
import { loadPartsFromConfig } from '../parts/asset_loader';
import { uiConfig } from '$lib/stores/system/ui-config.svelte';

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
    this.useDraco = options.useDraco ?? uiConfig.visualization.useDraco;

    const links = config.params.modelParams?.links;
    if (!links?.length) {
      throw new Error('SerialDH model configuration must contain at least one DH link');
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

      // Use a clear monochrome industrial palette with a restrained blue
      // accent, leaving enough surface response for the viewport lighting.
      for (const [partName, partGroup] of this.partGroups) {
        partGroup.traverse((object) => {
          const mesh = object as typeof object & { isMesh?: boolean; material?: MeshStandardMaterial | MeshStandardMaterial[] };
          if (!mesh.isMesh || !mesh.material) return;

          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const material of materials) {
            if (!(material instanceof MeshStandardMaterial)) continue;
            const { h, s } = material.color.getHSL({ h: 0, s: 0, l: 0 });
            const accent = partName === 'link7' && s > 0.35 && h > 0.12 && h < 0.2;
            const graphite = partName === 'link0' || partName === 'link2' || partName === 'link4' || partName === 'link6';
            material.color.set(accent ? '#1676c5' : graphite ? '#242c35' : '#e0e6eb');
            material.metalness = accent ? 0.2 : graphite ? 0.3 : 0.24;
            material.roughness = accent ? 0.3 : graphite ? 0.34 : 0.3;
            material.needsUpdate = true;
          }
        });
      }

      // Invert model relative to Three.js scene's default (+Z down) so table-mounted robot points +Z up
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
