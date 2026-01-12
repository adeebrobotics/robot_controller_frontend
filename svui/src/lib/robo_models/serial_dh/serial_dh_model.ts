import { Group, Vector3, Quaternion, Matrix4 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { logger } from '$lib/utils/logger';

import type { RobotModel, RobotPosition, RobotPartOrientations } from '$lib/robo_models/interfaces/robot_model';
import type { Orientation } from '../interfaces/orientation';

import { SerialDHParts, type SerialDHPartName } from './serial_dh_parts';

import { DOF, forwardKinematicsRad, mat4ToMatrix4, transMatToPos } from './serial_dh_kinematics';
import type { Mat4 } from './serial_dh_kinematics';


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
  readonly modelId = 'kuka_7_axis';

  // todo: this is wrong, the model should not have information about the configuration, the configuration should be determined at run time
  // there could be hundreds of robots that use the same model but each has a different configuration, same goes for delta robots
  readonly config: any = {};

  private rootGroup: Group = new Group();
  private partGroups = new Map<SerialDHPartName, Group>();
  private isAssetsLoaded = false;

  // ========== 3D Visualization Methods ==========

  async loadAssets(): Promise<void> {
    if (this.isAssetsLoaded) {
      logger.debug('Serial DH assets already loaded');
      return;
    }

    logger.info('Loading Serial DH 3D parts...');

    try {
      await this.load3DParts();
      this.isAssetsLoaded = true;

      this.updateFromJointAngles(this.getDefaultPosition().jointAngles);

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

      const threeMat = mat4ToMatrix4(mat);
      const o = new Vector3().setFromMatrixPosition(threeMat);
      const R = new Quaternion().setFromRotationMatrix(threeMat);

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

  private forwardKinematicsDeg(jointAnglesDeg: number[]): Mat4[] {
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
      const partName = `link${i + 1}` as SerialDHPartName
      const linkGroup = this.partGroups.get(partName);
      const Ti = frames[i + 1];

      if (!linkGroup || !Ti) continue;

      const transTi = mat4ToMatrix4(Ti);

      linkGroup.matrixAutoUpdate = false;
      linkGroup.matrix.copy(transTi);
    }

    // update world once
    this.rootGroup.updateMatrixWorld(true);
  }

  // ========== Private Implementation ==========

  private async load3DParts(): Promise<void> {
    const loader = new GLTFLoader();

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    loader.setDRACOLoader(dracoLoader);

    try {
      const loadPromises = Object.entries(SerialDHParts.models).map(
        async ([partName, partModel]) => {
          if (!partModel) return;

          const gltf = await loader.loadAsync(partModel.path);
          const model = gltf.scene.clone();

          if (partModel.scale) {
            const [sx, sy, sz] = partModel.scale;
            model.scale.set(sx, sy, sz);
          }

          const group = new Group();
          group.name = partName;
          group.add(model);

          group.matrixAutoUpdate = false;
          group.matrix.identity();

          this.partGroups.set(partName as SerialDHPartName, group);

          this.rootGroup.add(group);
        }
      );

      await Promise.all(loadPromises);

      if (this.partGroups.size === 0) {
        throw new Error('No parts loaded for Serial DH model');
      }
      
      // todo: this should be a global rotation outside serial_dh_model, bec  right now, robot is upside down wrt global coord frame in threejs window
      // rotate entire robot by 180 degrees around x, i.e flip z direction
      this.rootGroup.rotation.x = Math.PI;

      this.rootGroup.updateMatrixWorld(true);

      logger.info(`Loaded ${this.partGroups.size} Serial DH parts and built hierarchy`);
    } catch (error) {
      logger.error('Critical error loading parts:', error);
      throw error;
    }
  }
}

