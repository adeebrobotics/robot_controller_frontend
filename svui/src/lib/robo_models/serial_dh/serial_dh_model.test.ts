import { describe, expect, it } from 'vitest';
import { SerialDHRobotModel } from './serial_dh_model';
import type { SerialDhLinkConfig, SerialDHParams } from './serial_dh_config';
import type { RobotConfig } from '../interfaces/robot_config';

function createModel(jointCount: number): SerialDHRobotModel {
  const links: SerialDhLinkConfig[] = Array.from({ length: jointCount }, () => ({
    theta: 0,
    alpha: 0,
    a: 0,
    d: 0.1
  }));
  const config: RobotConfig<SerialDHParams> = {
    modelId: 'KUKA-LBR-iiwa-14-R820',
    units: 'meters',
    params: {
      dof: jointCount,
      modelParams: { links }
    }
  };

  return new SerialDHRobotModel(config);
}

describe('SerialDHRobotModel', () => {
  it.each([4, 6, 7, 8])('creates orientations for a configured %i-joint chain', (jointCount) => {
    const model = createModel(jointCount);
    const orientations = model.getPartOrientations({
      worldPos: [],
      jointAngles: Array(jointCount).fill(0),
      timestamp: 0
    });

    expect(Object.keys(orientations)).toHaveLength(jointCount + 1);
    expect(orientations).toHaveProperty(`link${jointCount}`);
    expect(model.getDefaultPosition().jointAngles).toHaveLength(jointCount);
    model.dispose();
  });

  it('rejects live positions that do not match the configured joint count', () => {
    const model = createModel(7);
    expect(() => model.getPartOrientations({
      worldPos: [],
      jointAngles: Array(6).fill(0),
      timestamp: 0
    })).toThrow(/Expected 7 joint positions, got 6/);
  });
});
