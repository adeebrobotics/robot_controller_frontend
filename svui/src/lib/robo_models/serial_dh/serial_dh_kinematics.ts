import { SERIAL_DH_CONFIG } from "./serial_dh_config";

const TOL_GIMBAL = 1e-6;

export type Mat3 = [
  [number, number, number],
  [number, number, number],
  [number, number, number]
];

export type Mat4 = [
  [number, number, number, number],
  [number, number, number, number],
  [number, number, number, number],
  [number, number, number, number]
];

function identity4(): Mat4 {
  return [
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 0],
    [0, 0, 0, 1]
  ];
}

function mat4Multiply(a: Mat4, b: Mat4): Mat4 {
  const out: Mat4 = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ];

  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) {
        sum += a[i][k] * b[k][j];
      }
      out[i][j] = sum;
    }
  }

  return out;
}

function rotMatToEuler(m: Mat3): [number, number, number] {
  let alpha: number;
  let betta: number;
  let gamma: number;

  const v = Math.abs(Math.abs(m[2][0]) - 1.0);
  if (v > TOL_GIMBAL) {
    betta = -Math.asin(m[2][0]);
    const cbetta = Math.cos(betta);
    alpha = Math.atan2(m[2][1] / cbetta, m[2][2] / cbetta);
    gamma = Math.atan2(m[1][0] / cbetta, m[0][0] / cbetta);
  } else {
    gamma = 0.0;
    if (m[2][0] < 0.0) {
      betta = Math.PI / 2;
      alpha = gamma + Math.atan2(m[0][1], m[0][2]);
    } else {
      betta = -Math.PI / 2;
      alpha = -gamma + Math.atan2(-m[0][1], -m[0][2]);
    }
  }

  return [alpha, betta, gamma];
}

// Specifically: Tait–Bryan angles: alpha beta gamma: x-y′-z″ (intrinsic rotations) or z-y-x (extrinsic rotations)
function eulerToRotMat(alpha: number, betta: number, gamma: number): Mat3 {
  const sx = Math.sin(alpha);
  const cx = Math.cos(alpha);

  const sy = Math.sin(betta);
  const cy = Math.cos(betta);

  const sz = Math.sin(gamma);
  const cz = Math.cos(gamma);

  return [
    [cy * cz, -cx * sz + sx * sy * cz,  sx * sz + cx * sy * cz],
    [cy * sz,  cx * cz + sx * sy * sz, -sx * cz + cx * sy * sz],
    [-sy,      sx * cy,                 cx * cy]
  ];
}

// pos: [X, Y, Z translation, X, Y, Z rotation] (Euler X Y' Z")
function posToTransMat(pos: [number, number, number, number, number, number]): Mat4 {
  const [x, y, z, alpha, betta, gamma] = pos;
  const r = eulerToRotMat(alpha, betta, gamma);

  return [
    [r[0][0], r[0][1], r[0][2], x],
    [r[1][0], r[1][1], r[1][2], y],
    [r[2][0], r[2][1], r[2][2], z],
    [0,       0,       0,       1]
  ];
}


function calcDhMat(alpha: number, a: number, d: number, theta: number): Mat4 {
  const ctheta = Math.cos(theta);
  const stheta = Math.sin(theta);
  const calpha = Math.cos(alpha);
  const salpha = Math.sin(alpha);


  return [
    [ctheta,        -stheta,         0,       a],
    [stheta * calpha, ctheta * calpha, -salpha, -d * salpha],
    [stheta * salpha, ctheta * salpha,  calpha,  d * calpha],
    [0,              0,               0,       1]
  ];
}

function transMatToPos(m: Mat4): [number, number, number, number, number, number] {
  const rot: Mat3 = [
    [m[0][0], m[0][1], m[0][2]],
    [m[1][0], m[1][1], m[1][2]],
    [m[2][0], m[2][1], m[2][2]]
  ];

  const [alpha, betta, gamma] = rotMatToEuler(rot);

  return [m[0][3], m[1][3], m[2][3], alpha, betta, gamma];
}

function transMatToRotMat(m: Mat4): Mat3 {
  return [
    [m[0][0], m[0][1], m[0][2]],
    [m[1][0], m[1][1], m[1][2]],
    [m[2][0], m[2][1], m[2][2]]
  ];
}

export interface ForwardKinematicsResult {
  frames: Mat4[]; // A_00..A_0n
  endEffector: {
    position: { x: number; y: number; z: number };
    euler: [number, number, number];
    rotMat: Mat3;
  };
}

// joint angles in radians
export function forwardKin(
  joint: number[],
  dhConfig = SERIAL_DH_CONFIG
): ForwardKinematicsResult {
  const dof = dhConfig.length;
  if (joint.length !== dof) {
    throw new Error(`Expected ${dof} joints, got ${joint.length}`);
  }

  const frames: Mat4[] = new Array(dof + 1);
  frames[0] = identity4();

  // Transformation from Tool Plate CS to Tool CS (هلق identity)
  const transMatTcs = posToTransMat([0, 0, 0, 0, 0, 0]);

  for (let i = 0; i < dof; i++) {
    const { thetaOffset, alpha, a, d } = dhConfig[i];

    const theta = joint[i] + thetaOffset;

    // modified DH 
    const alphaPrev = i > 0 ? dhConfig[i - 1].alpha : 0;
    const aPrev     = i > 0 ? dhConfig[i - 1].a     : 0;

    const dhMat = calcDhMat(alphaPrev, aPrev, d, theta);
    frames[i + 1] = mat4Multiply(frames[i], dhMat);
  }

  const transMat = mat4Multiply(frames[dof], transMatTcs);
  const [x, y, z, alpha, betta, gamma] = transMatToPos(transMat);
  const rotMatCur = transMatToRotMat(transMat);

  return {
    frames,
    endEffector: {
      position: { x, y, z },
      euler: [alpha, betta, gamma],
      rotMat: rotMatCur
    }
  };
}

export const DOF = SERIAL_DH_CONFIG.length;

export function computeForwardKinematics(jointAnglesRad: number[]) {
  const { frames } = forwardKin(jointAnglesRad);
  return frames; // Mat4[]
}

import { Matrix4 } from "three";

export function mat4ToThree(mat: Mat4): Matrix4 {
  const m = new Matrix4();

  m.set(
    mat[0][0], mat[0][1], mat[0][2], mat[0][3],
    mat[1][0], mat[1][1], mat[1][2], mat[1][3],
    mat[2][0], mat[2][1], mat[2][2], mat[2][3],
    mat[3][0], mat[3][1], mat[3][2], mat[3][3]
  );

  return m;
}
