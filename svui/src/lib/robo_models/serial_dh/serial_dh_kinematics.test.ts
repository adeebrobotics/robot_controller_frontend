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

  it('correctly calculates canonical KUKA 7-DOF zero pose end-effector position', () => {
    const kukaLinks: SerialDhLinkConfig[] = [
      { theta: 0, alpha: -Math.PI / 2, a: 0, d: 0.360 },
      { theta: 0, alpha:  Math.PI / 2, a: 0, d: 0.000 },
      { theta: 0, alpha:  Math.PI / 2, a: 0, d: 0.420 },
      { theta: 0, alpha: -Math.PI / 2, a: 0, d: 0.000 },
      { theta: 0, alpha: -Math.PI / 2, a: 0, d: 0.400 },
      { theta: 0, alpha:  Math.PI / 2, a: 0, d: 0.000 },
      { theta: 0, alpha:  0,           a: 0, d: 0.126 }
    ];

    const frames = forwardKinematicsRad(Array(7).fill(0), kukaLinks);
    expect(frames).toHaveLength(8);

    const eeFrame = frames[7];
    // Elements of Matrix4 column-major:
    // element 12 = X translation, 13 = Y translation, 14 = Z translation
    expect(eeFrame.elements[12]).toBeCloseTo(0.0, 4);
    expect(eeFrame.elements[13]).toBeCloseTo(0.0, 4);
    expect(eeFrame.elements[14]).toBeCloseTo(1.306, 4);
  });
});
