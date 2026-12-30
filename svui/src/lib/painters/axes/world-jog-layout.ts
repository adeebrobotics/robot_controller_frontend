import type { BaseAxis } from './base-axis';
import type { LinearAxisParams, TiltedCircleAxisParams, Projected3DArcAxisParams } from './axis-params';
import type { MarkerClickEvent } from './axis-types';
import { SimpleAxisFactory } from './simple-axis-factory';
import type { WorldType, Group } from '$lib/types/config.types';
import type { WorldAxisName } from '$lib/components/panels/jog/types/jog-panel.types';
import { uiConfig } from '$lib/stores/system/ui-config.svelte';
import { degreesToRadians } from '$lib/robo_models/interfaces/position-units';

export type { WorldType };

/**
 * Normalizes a raw world_type string or tag (e.g. "!XYZRz", "!XYZ", "XYZRxyz") to WorldType.
 * Defaults to 'XYZ' if missing or unrecognized.
 */
export function normalizeWorldType(value: unknown): WorldType {
  if (typeof value === 'string') {
    const cleaned = value.replace(/^!/, '').trim();
    if (cleaned === 'XYZ' || cleaned === 'XYZRz' || cleaned === 'XYZRxyz') {
      return cleaned;
    }
  } else if (value && typeof value === 'object') {
    const key = Object.keys(value)[0]?.replace(/^!/, '').trim();
    if (key === 'XYZ' || key === 'XYZRz' || key === 'XYZRxyz') {
      return key;
    }
  }
  return 'XYZ';
}

/**
 * Gets normalized WorldType from a motion group, defaulting to 'XYZ'.
 */
export function getGroupWorldType(group: { world_type?: unknown } | null | undefined): WorldType {
  if (group?.world_type) {
    return normalizeWorldType(group.world_type);
  }
  return 'XYZ';
}

export interface WorldDofDescriptor {
  key: WorldAxisName;
  label: string;
  kind: 'linear' | 'rotary';
  unit: 'mm' | 'deg';
}

export function getWorldDofsForType(worldType: WorldType): WorldDofDescriptor[] {
  switch (worldType) {
    case 'XYZ':
      return [
        { key: 'x', label: 'X', kind: 'linear', unit: 'mm' },
        { key: 'y', label: 'Y', kind: 'linear', unit: 'mm' },
        { key: 'z', label: 'Z', kind: 'linear', unit: 'mm' }
      ];
    case 'XYZRz':
      return [
        { key: 'x', label: 'X', kind: 'linear', unit: 'mm' },
        { key: 'y', label: 'Y', kind: 'linear', unit: 'mm' },
        { key: 'z', label: 'Z', kind: 'linear', unit: 'mm' },
        { key: 'rz', label: 'RZ', kind: 'rotary', unit: 'deg' }
      ];
    case 'XYZRxyz':
      return [
        { key: 'x', label: 'X', kind: 'linear', unit: 'mm' },
        { key: 'y', label: 'Y', kind: 'linear', unit: 'mm' },
        { key: 'z', label: 'Z', kind: 'linear', unit: 'mm' },
        { key: 'rx', label: 'RX', kind: 'rotary', unit: 'deg' },
        { key: 'ry', label: 'RY', kind: 'rotary', unit: 'deg' },
        { key: 'rz', label: 'RZ', kind: 'rotary', unit: 'deg' }
      ];
  }
}

export interface WorldJogLayoutOptions {
  canvasWidth?: number;
  canvasHeight?: number;
  tiltAngle?: number;
  axisLength?: number;
  mode?: 'projected3D' | 'tiltedCircle';
  isZUp?: boolean;
  /** Exchange the projected X/Y directions to match the SerialDH/KUKA 3D view. */
  swapXY?: boolean;
  robotType?: 'Delta' | 'SerialDH';
  rz?: Partial<Projected3DArcAxisParams> | Partial<TiltedCircleAxisParams>;
  rx?: Partial<Projected3DArcAxisParams> | Partial<TiltedCircleAxisParams>;
  ry?: Partial<Projected3DArcAxisParams> | Partial<TiltedCircleAxisParams>;
}

/**
 * Resolves whether the Z axis points upwards for the given world type and options.
 * Defaults to true for SerialDH / XYZRxyz, and false for Delta / XYZRz.
 */
export function resolveIsZUp(worldType: WorldType, options?: WorldJogLayoutOptions): boolean {
  if (options?.isZUp !== undefined) {
    return options.isZUp;
  }
  if (options?.robotType) {
    return options.robotType === 'SerialDH';
  }
  return worldType === 'XYZRxyz';
}

/**
 * Calculate Cartesian linear axis start and end points in canvas screen space
 */
export function getLinearAxesCoords(
  hAngleRad: number,
  center: [number, number],
  axisLength: number,
  isZUp: boolean = false
) {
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
  const zAx: [number, number][] = isZUp ? [
    [center[0], center[1] + l],               // -Z (bottom)
    [center[0], center[1] - l]                // +Z (top)
  ] : [
    [center[0], center[1] - l],               // -Z (top)
    [center[0], center[1] + l]                // +Z (bottom)
  ];
  return { x: xAx, y: yAx, z: zAx };
}

/**
 * Creates the set of BaseAxis instances for World Jog based on world_type
 */
export function createWorldJogAxes(
  worldType: WorldType,
  options?: WorldJogLayoutOptions,
  onMarkerClick?: (event: MarkerClickEvent) => void
): BaseAxis[] {
  const drawConfig = uiConfig.jog.drawing;
  const canvasWidth = options?.canvasWidth ?? drawConfig.canvasWidth;
  const canvasHeight = options?.canvasHeight ?? drawConfig.canvasHeight;
  const tiltAngle = options?.tiltAngle ?? drawConfig.tiltAngle;
  const axisLength = options?.axisLength ?? drawConfig.axisLength;
  const isZUp = resolveIsZUp(worldType, options);

  const centerX = canvasWidth / 2;
  const centerY = canvasHeight / 2;
  const hAngleRad = degreesToRadians(tiltAngle);
  const projectedCoords = getLinearAxesCoords(hAngleRad, [centerX, centerY], axisLength, isZUp);
  // The KUKA/SerialDH scene uses the opposite screen projection for X and Y.
  // Swapping the projected directions preserves the logical jog labels/commands
  // while making the canvas frame agree with the robot's 3D world frame.
  const axCoords = options?.swapXY ? {
    x: projectedCoords.y,
    y: projectedCoords.x,
    z: projectedCoords.z
  } : projectedCoords;

  const axes: BaseAxis[] = [];

  // Linear Axes (X, Y, Z) - drawn for all world types
  const xAxisParams: LinearAxisParams = {
    type: 'linear',
    start: axCoords.x[0],
    end: axCoords.x[1]
  };
  axes.push(
    SimpleAxisFactory.createAxis('x', 'X', drawConfig.colors.x, xAxisParams, undefined, onMarkerClick)
  );

  const yAxisParams: LinearAxisParams = {
    type: 'linear',
    start: axCoords.y[0],
    end: axCoords.y[1]
  };
  axes.push(
    SimpleAxisFactory.createAxis('y', 'Y', drawConfig.colors.y, yAxisParams, undefined, onMarkerClick)
  );

  const zAxisParams: LinearAxisParams = {
    type: 'linear',
    start: axCoords.z[0],
    end: axCoords.z[1]
  };
  axes.push(
    SimpleAxisFactory.createAxis('z', 'Z', drawConfig.colors.z, zAxisParams, undefined, onMarkerClick)
  );

  if (worldType === 'XYZ') {
    // XYZ: Only linear axes
    return axes;
  }

  if (worldType === 'XYZRz') {
    // XYZRz: Linear axes + RZ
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
        SimpleAxisFactory.createAxis('rz', 'RZ', drawConfig.colors.rz, rzParams, undefined, onMarkerClick)
      );
    } else {
      const rzParams: Projected3DArcAxisParams = {
        type: 'projected3DArc',
        center3D: [0, 0, 100],
        normalAxis: 'z',
        radius: 75,
        startAngle: -23,
        endAngle: 113,
        tiltAngle,
        canvasCenter: [centerX, centerY],
        labelOffset: [22, 6],
        isZUp,
        ...(options?.rz as Partial<Projected3DArcAxisParams>)
      };
      axes.push(
        SimpleAxisFactory.createAxis('rz', 'RZ', drawConfig.colors.rz, rzParams, undefined, onMarkerClick)
      );
    }
  } else if (worldType === 'XYZRxyz') {
    // XYZRxyz: Linear axes + RX, RY, RZ
    const isTiltedCircle = (options?.mode ?? drawConfig.mode) === 'tiltedCircle' || options?.rz?.type === 'tiltedCircle';
    if (isTiltedCircle) {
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
        SimpleAxisFactory.createAxis('rz', 'RZ', drawConfig.colors.rz, rzParams, undefined, onMarkerClick)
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
        SimpleAxisFactory.createAxis('rx', 'RX', drawConfig.colors.rx, rxParams, undefined, onMarkerClick)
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
        SimpleAxisFactory.createAxis('ry', 'RY', drawConfig.colors.ry, ryParams, undefined, onMarkerClick)
      );
    } else {
      // Default: True 3D Axonometric Projected Arcs (Inter-Axis Corner Layout)
      const rzParams: Projected3DArcAxisParams = {
        type: 'projected3DArc',
        center3D: [0, 0, -30],
        normalAxis: 'z',
        radius: 85,
        startAngle: 0,
        endAngle: 90,
        tiltAngle,
        canvasCenter: [centerX, centerY],
        labelOffset: [22, 6],
        isZUp,
        ...(options?.rz as Partial<Projected3DArcAxisParams>)
      };
      axes.push(
        SimpleAxisFactory.createAxis('rz', 'RZ', drawConfig.colors.rz, rzParams, undefined, onMarkerClick)
      );

      const rxParams: Projected3DArcAxisParams = {
        type: 'projected3DArc',
        center3D: [-30, 0, 0],
        normalAxis: 'x',
        radius: 85,
        startAngle: 0,
        endAngle: 90,
        tiltAngle,
        canvasCenter: [centerX, centerY],
        labelOffset: [0, 0],
        isZUp,
        ...(options?.rx as Partial<Projected3DArcAxisParams>)
      };
      axes.push(
        SimpleAxisFactory.createAxis('rx', 'RX', drawConfig.colors.rx, rxParams, undefined, onMarkerClick)
      );

      const ryParams: Projected3DArcAxisParams = {
        type: 'projected3DArc',
        center3D: [0, -30, 0],
        normalAxis: 'y',
        radius: 85,
        startAngle: 0,
        endAngle: 90,
        tiltAngle,
        canvasCenter: [centerX, centerY],
        labelOffset: [0, 0],
        isZUp,
        ...(options?.ry as Partial<Projected3DArcAxisParams>)
      };
      axes.push(
        SimpleAxisFactory.createAxis('ry', 'RY', drawConfig.colors.ry, ryParams, undefined, onMarkerClick)
      );
    }
  }

  return axes;
}

