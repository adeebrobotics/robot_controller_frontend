import { Group, Vector3, Quaternion, Matrix4 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { logger } from '$lib/utils/logger';

import type { RobotModel, RobotPosition, RobotPartOrientations } from '$lib/robo_models/interfaces/robot_model';

import { Kuka7Config } from '$lib/config/kuka_7_axis_config';
import { Kuka7Parts, type Kuka7PartName } from './kuka_7_axis_parts';

//(modified DH)
import { computeForwardKinematics, DOF, mat4ToThree } from './serial_dh_kinematics';
import type { Mat4 } from './serial_dh_kinematics';

/**
 * KUKA 7-axis position format
 */
export interface Kuka7AxisPosition extends RobotPosition {
  // joint angles in degrees
  jointAngles: number[];
  // world position of base frame (meters)
  worldPos: [number, number, number];
}

// helper: deg → rad
const deg2rad = (d: number) => (d * Math.PI) / 180;


const VISUAL_OFFSETS: Record<Kuka7PartName | 'base', Matrix4> = {
  base: new Matrix4().identity(),
  link1: new Matrix4().identity(),
  link2: new Matrix4().identity(),
  link3: new Matrix4().identity(),
  link4: new Matrix4().identity(),
  link5: new Matrix4().identity(),
  link6: new Matrix4().identity(),
  link7: new Matrix4().identity()
};

export class Kuka7AxisRobotModel implements RobotModel {
  readonly modelId = 'kuka_7_axis';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly config: any = Kuka7Config;

  private rootGroup: Group = new Group();
  private partGroups: Map<string, Group> = new Map(); 
  private isAssetsLoaded = false;

  // temp matrices to avoid allocations every frame
  private _tmpFinalMat = new Matrix4();

  // ========== 3D Visualization Methods ==========

  async loadAssets(): Promise<void> {
    if (this.isAssetsLoaded) {
      logger.debug('KUKA 7-axis assets already loaded');
      return;
    }

    logger.info('Loading KUKA 7-axis 3D parts...');

    try {
      await this.load3DParts();
      this.isAssetsLoaded = true;


      this.updateFromJointAngles(this.getDefaultPosition().jointAngles);

      logger.info('KUKA 7-axis 3D assets loaded successfully');
    } catch (error) {
      logger.error('Failed to load KUKA 7-axis 3D assets:', error);
      throw error;
    }
  }

  getObject3D(): Group {
    return this.rootGroup;
  }

  
  getPartOrientations(position?: any): RobotPartOrientations {
    
    const pos = position as Partial<Kuka7AxisPosition> | undefined;

    const jointAnglesDeg = Array.isArray(pos?.jointAngles)
      ? pos!.jointAngles
      : this.getDefaultPosition().jointAngles;

    const joints = jointAnglesDeg.slice(0, DOF);
    while (joints.length < DOF) joints.push(0);

    const jointAnglesRad = joints.map(deg2rad);
    const global = computeForwardKinematics(jointAnglesRad); // Mat4[]

    const result: any = {};

    // base frame 0
    result.base = {
      o: new Vector3(0, 0, 0),
      R: new Quaternion()
    };

    for (let i = 0; i < DOF; i++) {
      const partName = `link${i + 1}`;
      const mat = global[i + 1];
      if (!mat) continue;

      const threeMat = mat4ToThree(mat);
      const o = new Vector3().setFromMatrixPosition(threeMat);
      const R = new Quaternion().setFromRotationMatrix(threeMat);

      result[partName] = { o, R };
    }

    return result as RobotPartOrientations;
  }

  private computeFkFromDegrees(jointAnglesDeg: number[]): Mat4[] {
    const jointAnglesRad = jointAnglesDeg.map(deg2rad);
    return computeForwardKinematics(jointAnglesRad);
  }

  getDefaultPosition(): Kuka7AxisPosition {
    const base = [10, 20, 30, 90, -50, 70, 70];
    const jointAngles = base.slice(0, DOF);
    while (jointAngles.length < DOF) jointAngles.push(0);

    return {
      jointAngles,
      worldPos: [0, 0, 0],
      timestamp: Date.now()
    };
  }

  getNextSamplePosition(): Kuka7AxisPosition | null {
    return null;
  }

  reset(): void {
    logger.debug('KUKA 7-axis model reset');
    this.updateFromJointAngles(this.getDefaultPosition().jointAngles);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  validatePosition(position: any): boolean {
    if (!position) return false;
    if (!Array.isArray(position.jointAngles)) return false;
    if (position.jointAngles.length !== DOF) return false;

    const wp = position.worldPos;
    if (!Array.isArray(wp) || wp.length !== 3) return false;

    return true;
  }

  getCoordinates(position: RobotPosition) {
    const anyPos = position as any;
    const wp = anyPos.worldPos ?? [0, 0, 0];
    const [x = 0, y = 0, z = 0] = wp;
    return { x, y, z };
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

    const joints = jointAnglesDeg.slice(0, DOF);
    while (joints.length < DOF) joints.push(0);

    const frames = this.computeFkFromDegrees(joints); // Mat4[]

    // base
    const base = this.partGroups.get('base');
    if (base) {
      base.matrixAutoUpdate = false;
      base.matrix.identity();
      base.matrix.multiply(VISUAL_OFFSETS.base);
    }

    // links (T_0i)
    for (let i = 0; i < DOF; i++) {
      const partName = `link${i + 1}` as Kuka7PartName;
      const linkGroup = this.partGroups.get(partName);
      const Ti = frames[i + 1];

      if (!linkGroup || !Ti) continue;

      const threeTi = mat4ToThree(Ti);
      const visual = VISUAL_OFFSETS[partName] ?? new Matrix4().identity();

      // finalMat = T_0i * visual
      this._tmpFinalMat.copy(threeTi).multiply(visual);

      linkGroup.matrixAutoUpdate = false;
      linkGroup.matrix.copy(this._tmpFinalMat);
    }

    // update world once
    this.rootGroup.updateMatrixWorld(true);
  }

  updateFromPosition(position: Kuka7AxisPosition): void {
    const { worldPos, jointAngles } = position;

    this.rootGroup.position.set(worldPos[0], worldPos[1], worldPos[2]);
    this.updateFromJointAngles(jointAngles);
  }

  // ------------------------------------------------------------------

  // ------------------------------------------------------------------

  updatePose(jointAngles: number[]): void {
    this.updateFromJointAngles(jointAngles);
  }

  updateVisuals(position?: any): void {
    if (position?.jointAngles) {
      this.updateFromPosition(position as Kuka7AxisPosition);
    } else {
      this.updateFromJointAngles(this.getDefaultPosition().jointAngles);
    }
  }

  updateKinematics(state: any): void {
    if (state?.jointAngles) {
      this.updateFromJointAngles(state.jointAngles);
    }
  }

  // ========== Private Implementation ==========

  private async load3DParts(): Promise<void> {
    const loader = new GLTFLoader();

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    loader.setDRACOLoader(dracoLoader);

    try {
      const loadPromises = Object.entries(Kuka7Parts.models).map(
        async ([partName, partModel]) => {
          if (!partModel) return;

          const gltf = await loader.loadAsync(partModel.path);
          const model = gltf.scene.clone();

          if (partModel.scale) {
            const [sx, sy, sz] = partModel.scale;
            model.scale.set(sx, sy, sz);
          }

          if (partModel.rotation) {
            const [rx, ry, rz] = partModel.rotation;
            model.rotation.set(rx, ry, rz);
          }

          const group = new Group();
          group.name = partName;
          group.add(model);

          group.matrixAutoUpdate = false;
          group.matrix.identity();

          this.partGroups.set(partName, group);
        }
      );

      await Promise.all(loadPromises);

      if (this.partGroups.size === 0) {
        throw new Error('No parts loaded for KUKA model');
      }

      this.rootGroup.clear();

      const baseGroup = this.partGroups.get('base');
      if (!baseGroup) throw new Error('Base part (base) not loaded');

      this.rootGroup.add(baseGroup);

      for (let i = 1; i <= DOF; i++) {
        const name = `link${i}`;
        const g = this.partGroups.get(name);
        if (g) this.rootGroup.add(g);
      }

      
      this.rootGroup.rotation.x = Math.PI;

      this.rootGroup.updateMatrixWorld(true);

      logger.info(`Loaded ${this.partGroups.size} KUKA parts and built hierarchy`);
    } catch (error) {
      logger.error('Critical error loading parts:', error);
      throw error;
    }
  }
}

export const kuka7AxisModel = new Kuka7AxisRobotModel();
