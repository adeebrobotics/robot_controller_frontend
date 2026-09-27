import type { BaseAxis } from './base-axis';
import type { LinearAxisParams, TiltedCircleAxisParams, Projected3DArcAxisParams } from './axis-params';
import type { MarkerClickEvent } from './axis-types';
import { SimpleAxisFactory } from './simple-axis-factory';
import type { GroupConfig } from '$lib/stores/controller/group.svelte';

export type RobotGroupKind = 'Delta' | 'SerialDH';

/**
 * Determine robot group kind from group configuration
 */
export function getRobotGroupKind(group: GroupConfig | null | undefined): RobotGroupKind {
  if (group?.group_type && 'SerialDH' in group.group_type) {
    return 'SerialDH';
  }
  return 'Delta';
}

export interface WorldJogLayoutOptions {
  canvasWidth?: number;
  canvasHeight?: number;
  tiltAngle?: number;
  axisLength?: number;
  mode?: 'projected3D' | 'tiltedCircle';
  rz?: Partial<Projected3DArcAxisParams> | Partial<TiltedCircleAxisParams>;
  rx?: Partial<Projected3DArcAxisParams> | Partial<TiltedCircleAxisParams>;
  ry?: Partial<Projected3DArcAxisParams> | Partial<TiltedCircleAxisParams>;
}

/**
 * Calculate Cartesian linear axis start and end points in canvas screen space
 */
export function getLinearAxesCoords(hAngleRad: number, center: [number, number], axisLength: number) {
  const l = axisLength;
  const ct = Math.cos(hAngleRad);
  const st = Math.sin(hAngleRad);
  
  const xAx: [number, number][] = [
    [center[0] - l * ct, center[1] - l * st], // -X (top-left)
    [center[0] + l * ct, center[1] + l * st]  // +X (bottom-right)
  ];
  const yAx: [number, number][] = [
    [center[0] + l * ct, center[1] - l * st], // -Y (top-right)
    [center[0] - l * ct, center[1] + l * st]  // +Y (bottom-left)
  ];
  const zAx: [number, number][] = [
    [center[0], center[1] - l],              // -Z (top)
    [center[0], center[1] + l]               // +Z (bottom)
  ];
  return { x: xAx, y: yAx, z: zAx };
}

/**
 * Creates the set of BaseAxis instances for World Jog based on robot group kind
 */
export function createWorldJogAxes(
  robotKind: RobotGroupKind,
  options?: WorldJogLayoutOptions,
  onMarkerClick?: (event: MarkerClickEvent) => void
): BaseAxis[] {
  const canvasWidth = options?.canvasWidth ?? 400;
  const canvasHeight = options?.canvasHeight ?? 400;
  const tiltAngle = options?.tiltAngle ?? 15;
  const axisLength = options?.axisLength ?? 175;

  const centerX = canvasWidth / 2;
  const centerY = canvasHeight / 2;
  const hAngleRad = (tiltAngle * Math.PI) / 180;
  const axCoords = getLinearAxesCoords(hAngleRad, [centerX, centerY], axisLength);

  const axes: BaseAxis[] = [];

  // Linear Axes (X, Y, Z)
  const xAxisParams: LinearAxisParams = {
    type: 'linear',
    start: axCoords.x[0],
    end: axCoords.x[1]
  };
  axes.push(
    SimpleAxisFactory.createAxis('x', 'X', '#dc2626', xAxisParams, undefined, onMarkerClick)
  );

  const yAxisParams: LinearAxisParams = {
    type: 'linear',
    start: axCoords.y[0],
    end: axCoords.y[1]
  };
  axes.push(
    SimpleAxisFactory.createAxis('y', 'Y', '#16a34a', yAxisParams, undefined, onMarkerClick)
  );

  const zAxisParams: LinearAxisParams = {
    type: 'linear',
    start: axCoords.z[0],
    end: axCoords.z[1]
  };
  axes.push(
    SimpleAxisFactory.createAxis('z', 'Z', '#2563eb', zAxisParams, undefined, onMarkerClick)
  );

  if (robotKind === 'Delta') {
    // Delta: XYZ + RZ
    if (options?.rz?.type === 'tiltedCircle') {
      const rzParams: TiltedCircleAxisParams = {
        type: 'tiltedCircle',
        center: [centerX, centerY + 100],
        radius: 80,
        tiltAngle: tiltAngle + 15 + 90, // 120 deg
        startAngle: 0,
        endAngle: 180,
        rotation: 0,
        ...(options.rz as Partial<TiltedCircleAxisParams>)
      };
      axes.push(
        SimpleAxisFactory.createAxis('rz', 'RZ', '#9333ea', rzParams, undefined, onMarkerClick)
      );
    } else {
      const rzParams: Projected3DArcAxisParams = {
        type: 'projected3DArc',
        center3D: [0, 0, 100],
        normalAxis: 'z',
        radius: 75,
        startAngle: -45,
        endAngle: 135,
        tiltAngle,
        canvasCenter: [centerX, centerY],
        ...(options?.rz as Partial<Projected3DArcAxisParams>)
      };
      axes.push(
        SimpleAxisFactory.createAxis('rz', 'RZ', '#9333ea', rzParams, undefined, onMarkerClick)
      );
    }
  } else {
    // SerialDH: XYZ + RX, RY, RZ
    if (options?.mode === 'tiltedCircle' || options?.rz?.type === 'tiltedCircle') {
      const rzParams: TiltedCircleAxisParams = {
        type: 'tiltedCircle',
        center: [centerX, centerY + 110],
        radius: 70,
        tiltAngle: 120,
        startAngle: 0,
        endAngle: 180,
        rotation: 0,
        ...(options?.rz as Partial<TiltedCircleAxisParams>)
      };
      axes.push(
        SimpleAxisFactory.createAxis('rz', 'RZ', '#9333ea', rzParams, undefined, onMarkerClick)
      );

      const rxParams: TiltedCircleAxisParams = {
        type: 'tiltedCircle',
        center: [centerX - 60, centerY + 65],
        radius: 52,
        tiltAngle: 120,
        startAngle: 0,
        endAngle: 180,
        rotation: 15,
        ...(options?.rx as Partial<TiltedCircleAxisParams>)
      };
      axes.push(
        SimpleAxisFactory.createAxis('rx', 'RX', '#f43f5e', rxParams, undefined, onMarkerClick)
      );

      const ryParams: TiltedCircleAxisParams = {
        type: 'tiltedCircle',
        center: [centerX + 60, centerY + 65],
        radius: 52,
        tiltAngle: 120,
        startAngle: 0,
        endAngle: 180,
        rotation: -15,
        ...(options?.ry as Partial<TiltedCircleAxisParams>)
      };
      axes.push(
        SimpleAxisFactory.createAxis('ry', 'RY', '#0d9488', ryParams, undefined, onMarkerClick)
      );
    } else {
      // Default: True 3D Axonometric Projected Arcs
      const rzParams: Projected3DArcAxisParams = {
        type: 'projected3DArc',
        center3D: [0, 0, 90],
        normalAxis: 'z',
        radius: 60,
        startAngle: -45,
        endAngle: 135,
        tiltAngle,
        canvasCenter: [centerX, centerY],
        ...(options?.rz as Partial<Projected3DArcAxisParams>)
      };
      axes.push(
        SimpleAxisFactory.createAxis('rz', 'RZ', '#9333ea', rzParams, undefined, onMarkerClick)
      );

      const rxParams: Projected3DArcAxisParams = {
        type: 'projected3DArc',
        center3D: [-90, 0, 0],
        normalAxis: 'x',
        radius: 55,
        startAngle: -115,
        endAngle: 35,
        tiltAngle,
        canvasCenter: [centerX, centerY],
        ...(options?.rx as Partial<Projected3DArcAxisParams>)
      };
      axes.push(
        SimpleAxisFactory.createAxis('rx', 'RX', '#f43f5e', rxParams, undefined, onMarkerClick)
      );

      const ryParams: Projected3DArcAxisParams = {
        type: 'projected3DArc',
        center3D: [0, -90, 0],
        normalAxis: 'y',
        radius: 55,
        startAngle: 225,
        endAngle: 45,
        tiltAngle,
        canvasCenter: [centerX, centerY],
        ...(options?.ry as Partial<Projected3DArcAxisParams>)
      };
      axes.push(
        SimpleAxisFactory.createAxis('ry', 'RY', '#0d9488', ryParams, undefined, onMarkerClick)
      );
    }
  }

  return axes;
}

