import { describe, expect, it } from 'vitest';
import type { Group } from '$lib/types/config.types';
import { serialDhRobotConfigFromGroup } from './serial_dh_config';

function createSerialGroup(jointCount: number): Group {
  return {
    model_name: 'KUKA-LBR-iiwa-14-R820',
    axs_idx_vec: Array.from({ length: jointCount }, (_, index) => index),
    pos: [0, 0, 0, 0, 0, 0],
    blending: 'none',
    world_type: 'XYZ',
    group_type: {
      SerialDH: {
        theta: Array(jointCount).fill(90),
        a: Array(jointCount).fill(25),
        d: Array(jointCount).fill(400),
        alpha: Array(jointCount).fill(-90),
        joint_type: Array(jointCount).fill('Revolute')
      }
    }
  };
}

describe('serialDhRobotConfigFromGroup', () => {
  it.each([4, 6, 7, 8])('converts a %i-joint group to model units', (jointCount) => {
    const config = serialDhRobotConfigFromGroup(createSerialGroup(jointCount));
    const links = config.params.modelParams?.links;

    expect(config.modelId).toBe('KUKA-LBR-iiwa-14-R820');
    expect(config.params.dof).toBe(jointCount);
    expect(links).toHaveLength(jointCount);
    expect(links?.[0]).toEqual({
      theta: Math.PI / 2,
      alpha: -Math.PI / 2,
      a: 0.025,
      d: 0.4
    });
  });

  it('handles group with undefined joint_type gracefully', () => {
    const group = createSerialGroup(7);
    if ('SerialDH' in group.group_type) {
      delete (group.group_type.SerialDH as any).joint_type;
    }
    const config = serialDhRobotConfigFromGroup(group);
    expect(config.params.dof).toBe(7);
  });

  it('rejects inconsistent DH arrays', () => {
    const group = createSerialGroup(7);
    if ('SerialDH' in group.group_type) {
      group.group_type.SerialDH.alpha.pop();
    }

    expect(() => serialDhRobotConfigFromGroup(group)).toThrow(/same non-zero length/);
  });

  it('requires the group-level model_name', () => {
    const group = createSerialGroup(7);
    delete group.model_name;

    expect(() => serialDhRobotConfigFromGroup(group)).toThrow(/define model_name/);
  });
});
