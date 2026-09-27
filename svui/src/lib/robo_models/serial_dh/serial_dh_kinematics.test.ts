import { describe, expect, it } from 'vitest';
import { forwardKinematicsRad } from './serial_dh_kinematics';
import type { SerialDhLinkConfig } from './serial_dh_config';

function createLinks(jointCount: number): SerialDhLinkConfig[] {
  return Array.from({ length: jointCount }, () => ({
    theta: 0,
    alpha: 0,
    a: 0,
    d: 0
  }));
}

describe('forwardKinematicsRad', () => {
  it.each([6, 7])('computes a %i-joint chain from its supplied config', (jointCount) => {
    const frames = forwardKinematicsRad(Array(jointCount).fill(0), createLinks(jointCount));
    expect(frames).toHaveLength(jointCount + 1);
  });

  it('uses the supplied DH offsets and joint positions', () => {
    const links = [{ theta: 0, alpha: 0, a: 0, d: 0.4 }];
    const zeroPose = forwardKinematicsRad([0], links)[1];
    const quarterTurn = forwardKinematicsRad([Math.PI / 2], links)[1];

    expect(zeroPose.elements[14]).toBeCloseTo(0.4);
    expect(quarterTurn.elements[0]).toBeCloseTo(0);
    expect(quarterTurn.elements[1]).toBeCloseTo(1);
    expect(quarterTurn.elements[14]).toBeCloseTo(0.4);
  });

  it('rejects a pose with a different joint count from the DH config', () => {
    expect(() => forwardKinematicsRad([0], createLinks(7))).toThrow(/Expected 7 joints, got 1/);
  });
});
