import { config } from "$lib/stores/controller/config.svelte";
import type { GroupType, SerialDHType } from "$lib/types/controller.types";
import { SERIAL_DH_CONFIG } from "./serial_dh_config";
import { Matrix3, Matrix4 } from "three";

const TOL_GIMBAL = 1e-6;

function elm3(matrix3: Matrix3, row: number, col: number): number {
  return matrix3.elements[col * 3 + row];
}

function elm4(matrix4: Matrix4, row: number, col: number): number {
  return matrix4.elements[col * 4 + row];
}

function rotMatToEuler(m: Matrix3): [number, number, number] {
  let alpha: number;
  let betta: number;
  let gamma: number;

  const v = Math.abs(Math.abs(elm3(m, 2, 0)) - 1.0);
  if (v > TOL_GIMBAL) {
    betta = -Math.asin(elm3(m, 2, 0));
    const cbetta = Math.cos(betta);
    alpha = Math.atan2(elm3(m, 2, 1) / cbetta, elm3(m, 2, 2) / cbetta);
    gamma = Math.atan2(elm3(m, 1, 0) / cbetta, elm3(m, 0, 0) / cbetta);
  } else {
    gamma = 0.0;
    if (elm3(m, 2, 0) < 0.0) {
      betta = Math.PI / 2;
      alpha = gamma + Math.atan2(elm3(m, 0, 1), elm3(m, 0, 2));
    } else {
      betta = -Math.PI / 2;
      alpha = -gamma + Math.atan2(-elm3(m, 0, 1), -elm3(m, 0, 2));
    }
  }

  return [alpha, betta, gamma];
}

// Specifically: Tait–Bryan angles: alpha beta gamma: x-y′-z″ (intrinsic rotations) or z-y-x (extrinsic rotations)
function eulerToRotMat(alpha: number, betta: number, gamma: number): Matrix3 {
  const sx = Math.sin(alpha);
  const cx = Math.cos(alpha);

  const sy = Math.sin(betta);
  const cy = Math.cos(betta);

  const sz = Math.sin(gamma);
  const cz = Math.cos(gamma);

  return new Matrix3(cy * cz, -cx * sz + sx * sy * cz,  sx * sz + cx * sy * cz,
                     cy * sz,  cx * cz + sx * sy * sz, -sx * cz + cx * sy * sz,
                         -sy,                 sx * cy,                 cx * cy);
}

// pos: [X, Y, Z translation, X, Y, Z rotation] (Euler X Y' Z")
function posToTransMat(pos: [number, number, number, number, number, number]): Matrix4 {
  const [x, y, z, alpha, betta, gamma] = pos;
  const r = eulerToRotMat(alpha, betta, gamma);

  return new Matrix4(elm3(r, 0, 0), elm3(r, 0, 1), elm3(r, 0, 2), x,
                     elm3(r, 1, 0), elm3(r, 1, 1), elm3(r, 1, 2), y,
                     elm3(r, 2, 0), elm3(r, 2, 1), elm3(r, 2, 2), z,
                                 0,             0,             0, 1);
}

function calcDHMat(alpha: number, a: number, d: number, theta: number): Matrix4 {
  const ctheta = Math.cos(theta);
  const stheta = Math.sin(theta);
  const calpha = Math.cos(alpha);
  const salpha = Math.sin(alpha);

  return new Matrix4(         ctheta,         -stheta,       0,           a,
                     stheta * calpha, ctheta * calpha, -salpha, -d * salpha,
                     stheta * salpha, ctheta * salpha,  calpha,  d * calpha,
                                   0,               0,       0,           1);
}

export function transMatToRotMat(m: Matrix4): Matrix3 {

  return new Matrix3(elm4(m, 0, 0), elm4(m, 0, 1), elm4(m, 0, 2),
                     elm4(m, 1, 0), elm4(m, 1, 1), elm4(m, 1, 2),
                     elm4(m, 2, 0), elm4(m, 2, 1), elm4(m, 2, 2));
}

export function transMatToPos(m: Matrix4): [number, number, number, number, number, number] {

  const rot = transMatToRotMat(m);

  const [alpha, betta, gamma] = rotMatToEuler(rot);

  return [elm4(m, 0, 3), elm4(m, 1, 3), elm4(m, 2, 3), alpha, betta, gamma];
}

function getSerialDH(): SerialDHType | undefined {

  // TODO: check the pattern, should this be imported directly?
  let group_type = config.configuration()?.groups[0]?.group_type;

  if (group_type && 'SerialDH' in group_type) {
      return group_type.SerialDH;
  }
  return undefined;
}

export const DOF = SERIAL_DH_CONFIG.length;
const frames = Array.from({length:DOF+1}, () => new Matrix4()); // don't reallocate every time
//const serial_dh_config = getSerialDH() as SerialDHType;

export function forwardKinematicsRad(
  jointPos: number[],
  dhConfig = SERIAL_DH_CONFIG
): Matrix4[] {

  if (jointPos.length !== DOF) {
    throw new Error(`Expected ${DOF} joints, got ${jointPos.length}`);
  }

  frames[0].identity();

  for (let i = 0; i < DOF; i++) {
    // modified DH
    const alphaPrev = i > 0 ? dhConfig[i - 1].alpha : 0;
    const aPrev     = i > 0 ? dhConfig[i - 1].a     : 0;
    const d         = dhConfig[i].d;
    const theta     = dhConfig[i].theta;
    // const alphaPrev = i > 0 ? serial_dh_config.alpha[i - 1] : 0;
    // const aPrev     = i > 0 ? serial_dh_config.a    [i - 1] : 0;
    // const d         =         serial_dh_config.d    [i];
    // const theta     =         serial_dh_config.theta[i];

    const dhMat = calcDHMat(alphaPrev, aPrev, d, jointPos[i] + theta);
    frames[i + 1].multiplyMatrices(frames[i], dhMat);
  }
  return frames;
}
