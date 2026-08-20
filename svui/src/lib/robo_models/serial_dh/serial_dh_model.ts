import { Group, Vector3, Quaternion, Matrix4 } from 'three';
import { logger } from '$lib/utils/logger';

import type { RobotModel, RobotPosition, RobotPartOrientations } from '$lib/robo_models/interfaces/robot_model';
import type { Orientation } from '../interfaces/orientation';

import { SerialDHParts } from './serial_dh_parts';
import { DOF, forwardKinematicsRad, transMatToPos } from './serial_dh_kinematics';
import { loadPartsFromConfig } from '../parts/asset_loader';


/**
 * Delta-specific part orientations for 3D visualization
 * Individual part naming to match mesh names
 */
export interface SerialDHPartOrientations extends RobotPartOrientations {
  base: Orientation;
  link1: Orientation;
  link2: Orientation;
  link3: Orientation;
  link4: Orientation;
  link5: Orientation;
  link6: Orientation;
  link7: Orientation;
}

// helper: deg → rad
const deg2rad = (d: number) => (d * Math.PI) / 180;

export class SerialDHRobotModel implements RobotModel {
  readonly modelId = 'KUKA-LBR-iiwa-14-R820';

  // todo: this is wrong, the model should not have information about the configuration, the configuration should be determined at run time
  // there could be hundreds of robots that use the same model but each has a different configuration, same goes for delta robots
  readonly config: any = {};

  private rootGroup: Group = new Group();
  private partGroups = new Map<string, Group>();
  private isAssetsLoaded = false;

  // ========== 3D Visualization Methods ==========

  async loadAssets(): Promise<void> {
    if (this.isAssetsLoaded) {
      logger.debug('Serial DH assets already loaded');
      return;
    }

    logger.info('Loading Serial DH 3D parts...');

    try {
      // Use shared asset loader with DRACO support
      const loaded = await loadPartsFromConfig(SerialDHParts, { useDraco: true });
      this.rootGroup = loaded.rootGroup;
      this.partGroups = loaded.partGroups;

      // Apply model-specific global rotation (robot is upside down wrt Three.js global frame)
      this.rootGroup.rotation.x = Math.PI;
      this.rootGroup.updateMatrixWorld(true);

      this.updateFromJointAngles(this.getDefaultPosition().jointAngles);

      this.isAssetsLoaded = true;
      logger.info('Serial DH 3D assets loaded successfully');
    } catch (error) {
      logger.error('Failed to load Serial DH 3D assets:', error);
      throw error;
    }
  }

  getObject3D(): Group {
    return this.rootGroup;
  }

  getPartOrientations(position?: any): SerialDHPartOrientations {

    this.updateFromJointAngles(position.jointAngles);

    const jointAnglesDeg = position.jointAngles;
    //const jointAnglesRad = jointAnglesDeg.map(deg2rad);
    const global = this.forwardKinematicsDeg(jointAnglesDeg);

    let result: any = {};

    result['base'] = {
      o: new Vector3(0, 0, 0),
      R: new Quaternion()
    };

    for (let i = 0; i < DOF; i++) {
      const partName = `link${i + 1}`;
      const mat = global[i + 1];
      if (!mat) continue;

      const o = new Vector3().setFromMatrixPosition(mat);
      const R = new Quaternion().setFromRotationMatrix(mat);

      result[partName] = { o, R };
    }

    const orientations: SerialDHPartOrientations = {
      base: result['base'],
      link1: result['link1'],
      link2: result['link2'],
      link3: result['link3'],
      link4: result['link4'],
      link5: result['link5'],
      link6: result['link6'],
      link7: result['link7'],
    };

    return orientations;
  }

  private forwardKinematicsDeg(jointAnglesDeg: number[]): Matrix4[] {
    const jointAnglesRad = jointAnglesDeg.map(deg2rad);
    return forwardKinematicsRad(jointAnglesRad);
  }

  getDefaultPosition(): RobotPosition {
    const jointAnglesDeg = [0, 0, 0, -90, 0, 0, 0];
    return {
      jointAngles: jointAnglesDeg,
      worldPos: transMatToPos(this.forwardKinematicsDeg(jointAnglesDeg)[DOF]),
      timestamp: Date.now()
    };
  }

  dispose(): void {
    this.rootGroup.traverse((object: any) => {
      if (!object.material) return;

      if (Array.isArray(object.material)) {
        object.material.forEach((mat: any) => {
          if (mat?.dispose) mat.dispose();
        });
      } else if (object.material.dispose) {
        object.material.dispose();
      }
    });

    this.rootGroup.clear();
    this.partGroups.clear();
    this.isAssetsLoaded = false;
  }

  updateFromJointAngles(jointAnglesDeg: number[]): void {
    if (!this.partGroups.size) return;

    const frames = this.forwardKinematicsDeg(jointAnglesDeg);

    const base = this.partGroups.get('base');
    if (base) {
      base.matrixAutoUpdate = false;
      base.matrix.identity();
    }

    for (let i = 0; i < DOF; i++) {
      const partName = `link${i + 1}`;
      const linkGroup = this.partGroups.get(partName);
      const Ti = frames[i + 1];

      if (!linkGroup || !Ti) continue;

      linkGroup.matrixAutoUpdate = false;
      linkGroup.matrix.copy(Ti);
    }

    // update world once
    this.rootGroup.updateMatrixWorld(true);
  }

  // ========== Private Implementation ==========


}
