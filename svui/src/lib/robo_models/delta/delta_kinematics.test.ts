import { describe, expect, it } from 'vitest';
import { Quaternion } from 'three';
import { DeltaKinematics } from './delta_kinematics';
import { DeltaRobotModel } from './delta_model';
import { DeltaConfig, deltaModelParamsFromDeltaType } from './delta_config';
import type { DeltaType } from '$lib/types/config.types';

const deltaParams = deltaModelParamsFromDeltaType({
  base_radius: 255,
  base_offset: 90,
  upper_arm_length: 415,
  lower_arm_length: 808,
  platform_offset: 95,
  platform_radius: 76,
  motor_angles: [0, 120, 240],
  upper_arm_mass: 1.538,
  lower_arm_mass: 0.7668,
  lower_plate_mass: 1.275,
  upper_arm_cm_radius: 177,
  upper_arm_cm_inertia: 35645.37
} satisfies DeltaType);

function createDeltaModel(): DeltaRobotModel {
  return new DeltaRobotModel({
    ...DeltaConfig,
    params: {
      ...DeltaConfig.params,
      modelParams: deltaParams
    }
  });
}

describe('DeltaKinematics forward position', () => {
  it('derives a reachable platform pose from live joint angles', () => {
    const kinematics = new DeltaKinematics(deltaParams);

    // These are the angles shown with the inconsistent live Cartesian pose
    // (-214, -6, 187 mm); the configured workspace is 695-829 mm in Z.
    const position = kinematics.getEndEffectorPosition([-2.4, 2.1, 0.4]);

    expect(Math.hypot(position.x, position.y)).toBeLessThan(0.05);
    expect(position.z * 1000).toBeGreaterThan(695);
    expect(position.z * 1000).toBeLessThan(829);
  });

  it('keeps the platform fixed while the Rz output rotates in place', () => {
    const kinematics = new DeltaKinematics(deltaParams);
    const jointAngles = [-2.4, 2.1, 0.4];
    const position = kinematics.getEndEffectorPosition(jointAngles);
    const initial = kinematics.getOrientations(jointAngles, position, 0);
    const rotated = kinematics.getOrientations(jointAngles, position, Math.PI / 2);

    expect(rotated.platform.o.distanceTo(initial.platform.o)).toBeLessThan(1e-9);
    expect(rotated.lowerRz.o.distanceTo(initial.lowerRz.o)).toBeLessThan(1e-9);
    expect(rotated.platform.R.angleTo(new Quaternion())).toBeCloseTo(0);
    expect(rotated.lowerRz.R.angleTo(initial.lowerRz.R)).toBeGreaterThan(0.1);
  });

  it('rejects non-finite joint angles', () => {
    const kinematics = new DeltaKinematics(deltaParams);

    expect(() => kinematics.getEndEffectorPosition([Number.NaN, 0, 0]))
      .toThrow(/requires three finite joint angles/);
  });

  it('uses the live joint-derived pose when Cartesian feedback is inconsistent', () => {
    const model = createDeltaModel();
    const jointAngles = [-2.4, 2.1, 0.4];
    const expectedPosition = new DeltaKinematics(deltaParams).getEndEffectorPosition(jointAngles);
    const orientations = model.getPartOrientations({
      worldPos: [-214, -6, 187, 0, 0, -72.1],
      jointAngles,
      timestamp: 0
    });

    expect(orientations.platform.o.distanceTo(expectedPosition)).toBeLessThan(1e-9);
    expect(orientations.upperArm1.o.distanceTo(orientations.upperArm2.o)).toBeGreaterThan(0.4);
    expect(orientations.lowerArm1a.o.distanceTo(orientations.lowerArm1b.o)).toBeGreaterThan(0.1);
    model.dispose();
  });

  it('keeps the last valid pose when later telemetry is inconsistent', () => {
    const model = createDeltaModel();
    const jointAngles = [-2.4, 2.1, 0.4];
    const validPosition = new DeltaKinematics(deltaParams).getEndEffectorPosition(jointAngles);
    const validOrientations = model.getPartOrientations({
      worldPos: [
        validPosition.x * 1000,
        validPosition.y * 1000,
        validPosition.z * 1000,
        0,
        0,
        -72.1
      ],
      jointAngles,
      timestamp: 0
    });

    const afterInvalidUpdate = model.getPartOrientations({
      worldPos: [-214, -6, 187, 0, 0, -72.1],
      jointAngles,
      timestamp: 1
    });

    expect(afterInvalidUpdate.platform.o.distanceTo(validOrientations.platform.o)).toBeLessThan(1e-9);
    model.dispose();
  });
});
