import type { RobotConfig } from '../interfaces/robot_config';
import type { Group, SerialDHType } from '$lib/types/controller.types';

/** DH link values in the model's internal units (radians and meters). */
export interface SerialDhLinkConfig {
  theta: number;
  alpha: number;
  a: number;
  d: number;
}

export interface SerialDHParams {
  links: SerialDhLinkConfig[];
}

/**
 * Convert the selected controller group's DH values to the units used by the
 * Three.js model. The configuration UI expresses angles in degrees and
 * lengths in millimeters.
 */
export function serialDhRobotConfigFromGroup(group: Group): RobotConfig<SerialDHParams> {
  if (!group.group_type || !('SerialDH' in group.group_type)) {
    throw new Error('Selected group must have SerialDH parameters');
  }

  if (!group.model_name) {
    throw new Error('Selected SerialDH group must define model_name');
  }

  const dh = group.group_type.SerialDH;
  const links = serialDhLinksFromConfig(dh);

  return {
    modelId: group.model_name,
    units: 'meters',
    params: {
      dof: links.length,
      modelParams: { links }
    }
  };
}

export function serialDhLinksFromConfig(dh: SerialDHType): SerialDhLinkConfig[] {
  const jointTypeLength = dh.joint_type ? dh.joint_type.length : dh.theta.length;
  const lengths = [dh.theta.length, dh.a.length, dh.d.length, dh.alpha.length, jointTypeLength];
  if (lengths.some((length) => length === 0) || !lengths.every((length) => length === lengths[0])) {
    throw new Error('SerialDH theta, a, d, alpha, and joint_type arrays must have the same non-zero length');
  }

  const configuredValues = [...dh.theta, ...dh.alpha, ...dh.a, ...dh.d];
  if (configuredValues.some((value) => !Number.isFinite(value))) {
    throw new Error('SerialDH parameters must all be finite numbers');
  }

  return dh.theta.map((theta, index) => ({
    theta: degreesToRadians(theta),
    alpha: degreesToRadians(dh.alpha[index]),
    a: dh.a[index] / 1000,
    d: dh.d[index] / 1000
  }));
}

function degreesToRadians(degrees: number): number {
  return degrees * Math.PI / 180;
}
