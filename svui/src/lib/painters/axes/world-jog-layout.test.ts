import { describe, it, expect, vi } from 'vitest';
import {
  normalizeWorldType,
  getGroupWorldType,
  getWorldDofsForType,
  createWorldJogAxes,
  resolveIsZUp,
  getLinearAxesCoords
} from './world-jog-layout';
import { SimpleTiltedCircleAxis } from './simple-tilted-circle-axis';
import { Simple3DArcAxis } from './simple-3d-arc-axis';
import { DrawingUtils } from '../utils/drawing-utils';
import type { MarkerClickEvent } from './axis-types';

describe('World Jog Layout & Axis Drawing', () => {
  describe('normalizeWorldType', () => {
    it('normalizes string values with and without YAML exclamation mark tag', () => {
      expect(normalizeWorldType('XYZ')).toBe('XYZ');
      expect(normalizeWorldType('!XYZ')).toBe('XYZ');
      expect(normalizeWorldType('XYZRz')).toBe('XYZRz');
      expect(normalizeWorldType('!XYZRz')).toBe('XYZRz');
      expect(normalizeWorldType('XYZRxyz')).toBe('XYZRxyz');
      expect(normalizeWorldType('!XYZRxyz')).toBe('XYZRxyz');
    });

    it('normalizes object representations from YAML tag parsers', () => {
      expect(normalizeWorldType({ XYZ: null })).toBe('XYZ');
      expect(normalizeWorldType({ '!XYZRz': null })).toBe('XYZRz');
      expect(normalizeWorldType({ XYZRxyz: {} })).toBe('XYZRxyz');
    });

    it('defaults to XYZ for missing or unrecognized values', () => {
      expect(normalizeWorldType(null)).toBe('XYZ');
      expect(normalizeWorldType(undefined)).toBe('XYZ');
      expect(normalizeWorldType('')).toBe('XYZ');
      expect(normalizeWorldType('UnknownType')).toBe('XYZ');
    });
  });

  describe('getGroupWorldType', () => {
    it('extracts and normalizes world_type from group', () => {
      expect(getGroupWorldType({ world_type: '!XYZRz' })).toBe('XYZRz');
      expect(getGroupWorldType({ world_type: 'XYZRxyz' })).toBe('XYZRxyz');
      expect(getGroupWorldType({ world_type: '!XYZ' })).toBe('XYZ');
    });

    it('defaults to XYZ when group or world_type is missing', () => {
      expect(getGroupWorldType(null)).toBe('XYZ');
      expect(getGroupWorldType(undefined)).toBe('XYZ');
      expect(getGroupWorldType({})).toBe('XYZ');
    });
  });

  describe('getWorldDofsForType', () => {
    it('returns 3 DOFs for XYZ', () => {
      const dofs = getWorldDofsForType('XYZ');
      expect(dofs).toHaveLength(3);
      expect(dofs.map(d => d.key)).toEqual(['x', 'y', 'z']);
      expect(dofs.every(d => d.kind === 'linear' && d.unit === 'mm')).toBe(true);
    });

    it('returns 4 DOFs for XYZRz', () => {
      const dofs = getWorldDofsForType('XYZRz');
      expect(dofs).toHaveLength(4);
      expect(dofs.map(d => d.key)).toEqual(['x', 'y', 'z', 'rz']);
      expect(dofs.find(d => d.key === 'rz')?.kind).toBe('rotary');
      expect(dofs.find(d => d.key === 'rz')?.unit).toBe('deg');
    });

    it('returns 6 DOFs for XYZRxyz', () => {
      const dofs = getWorldDofsForType('XYZRxyz');
      expect(dofs).toHaveLength(6);
      expect(dofs.map(d => d.key)).toEqual(['x', 'y', 'z', 'rx', 'ry', 'rz']);
      expect(dofs.filter(d => d.kind === 'rotary')).toHaveLength(3);
    });
  });

  describe('resolveIsZUp', () => {
    it('defaults to true for XYZRxyz (SerialDH)', () => {
      expect(resolveIsZUp('XYZRxyz')).toBe(true);
    });

    it('defaults to false for XYZRz and XYZ (Delta / 3-DOF)', () => {
      expect(resolveIsZUp('XYZRz')).toBe(false);
      expect(resolveIsZUp('XYZ')).toBe(false);
    });

    it('respects explicit options.isZUp override', () => {
      expect(resolveIsZUp('XYZRz', { isZUp: true })).toBe(true);
      expect(resolveIsZUp('XYZRxyz', { isZUp: false })).toBe(false);
    });

    it('respects options.robotType', () => {
      expect(resolveIsZUp('XYZ', { robotType: 'SerialDH' })).toBe(true);
      expect(resolveIsZUp('XYZ', { robotType: 'Delta' })).toBe(false);
    });
  });

  describe('getLinearAxesCoords', () => {
    const center: [number, number] = [200, 200];
    const length = 100;
    const tiltRad = (15 * Math.PI) / 180;

    it('orients +Z downward when isZUp is false (Delta)', () => {
      const coords = getLinearAxesCoords(tiltRad, center, length, false);
      // z[0] is -Z (top), z[1] is +Z (bottom)
      expect(coords.z[0]).toEqual([200, 200 - 100]);
      expect(coords.z[1]).toEqual([200, 200 + 100]);
    });

    it('orients +Z upward when isZUp is true (Serial DH)', () => {
      const coords = getLinearAxesCoords(tiltRad, center, length, true);
      // z[0] is -Z (bottom), z[1] is +Z (top)
      expect(coords.z[0]).toEqual([200, 200 + 100]);
      expect(coords.z[1]).toEqual([200, 200 - 100]);
    });

    it('preserves identical X and Y axis screen geometry regardless of isZUp', () => {
      const coordsDown = getLinearAxesCoords(tiltRad, center, length, false);
      const coordsUp = getLinearAxesCoords(tiltRad, center, length, true);
      expect(coordsDown.x).toEqual(coordsUp.x);
      expect(coordsDown.y).toEqual(coordsUp.y);
    });
  });

  describe('createWorldJogAxes', () => {
    it('creates 3 axes for XYZ (only X, Y, Z linear)', () => {
      const axes = createWorldJogAxes('XYZ');
      expect(axes).toHaveLength(3);
      const names = axes.map(a => a.name);
      expect(names).toEqual(['x', 'y', 'z']);
    });

    it('creates 4 axes for XYZRz (XYZ + RZ)', () => {
      const axes = createWorldJogAxes('XYZRz');
      expect(axes).toHaveLength(4);
      const names = axes.map(a => a.name);
      expect(names).toEqual(['x', 'y', 'z', 'rz']);
    });

    it('creates 6 axes for XYZRxyz (XYZ + RZ + RX + RY)', () => {
      const axes = createWorldJogAxes('XYZRxyz');
      expect(axes).toHaveLength(6);
      const names = axes.map(a => a.name);
      expect(names).toEqual(['x', 'y', 'z', 'rz', 'rx', 'ry']);
    });

    it('creates inter-axis 3D projected arcs by default for XYZRxyz with -30 normal offsets', () => {
      const axes = createWorldJogAxes('XYZRxyz');
      const rz = axes.find(a => a.name === 'rz') as Simple3DArcAxis;
      const rx = axes.find(a => a.name === 'rx') as Simple3DArcAxis;
      const ry = axes.find(a => a.name === 'ry') as Simple3DArcAxis;

      expect(rz).toBeInstanceOf(Simple3DArcAxis);
      expect(rx).toBeInstanceOf(Simple3DArcAxis);
      expect(ry).toBeInstanceOf(Simple3DArcAxis);

      expect(rz.params.center3D).toEqual([0, 0, -30]);
      expect(rz.params.radius).toBe(85);
      expect(rz.params.startAngle).toBe(0);
      expect(rz.params.endAngle).toBe(90);

      expect(rx.params.center3D).toEqual([-30, 0, 0]);
      expect(rx.params.radius).toBe(85);
      expect(rx.params.startAngle).toBe(0);
      expect(rx.params.endAngle).toBe(90);

      expect(ry.params.center3D).toEqual([0, -30, 0]);
      expect(ry.params.radius).toBe(85);
      expect(ry.params.startAngle).toBe(0);
      expect(ry.params.endAngle).toBe(90);
    });

    it('wires click events correctly to onMarkerClick callback', () => {
      const clickHandler = vi.fn();
      const axes = createWorldJogAxes('XYZRxyz', undefined, clickHandler);

      const rxAxis = axes.find(a => a.name === 'rx') as SimpleTiltedCircleAxis;
      expect(rxAxis).toBeDefined();

      // Click near the positive end tip
      const endTipPos = (rxAxis as any).getPositionAtAngle(rxAxis.params.endAngle);
      const handled = rxAxis.handleClick(endTipPos);

      expect(handled).toBe(true);
      expect(clickHandler).toHaveBeenCalledTimes(1);
      const event: MarkerClickEvent = clickHandler.mock.calls[0][0];
      expect(event.axisName).toBe('rx');
      expect(event.direction).toBe('positive');
      expect(event.stepValue).toBe(1);
    });

    it('wires negative click correctly', () => {
      const clickHandler = vi.fn();
      const axes = createWorldJogAxes('XYZRxyz', undefined, clickHandler);

      const ryAxis = axes.find(a => a.name === 'ry') as SimpleTiltedCircleAxis;
      expect(ryAxis).toBeDefined();

      // Click near start tip (negative)
      const startTipPos = (ryAxis as any).getPositionAtAngle(ryAxis.params.startAngle);
      const handled = ryAxis.handleClick(startTipPos);

      expect(handled).toBe(true);
      expect(clickHandler).toHaveBeenCalledTimes(1);
      const event: MarkerClickEvent = clickHandler.mock.calls[0][0];
      expect(event.axisName).toBe('ry');
      expect(event.direction).toBe('negative');
      expect(event.stepValue).toBe(-1);
    });
  });

  describe('3D Axonometric Projection & Simple3DArcAxis', () => {
    it('projects cardinal axes along expected screen directions', () => {
      const center: [number, number] = [200, 200];
      const tilt = 15;
      const alphaRad = (tilt * Math.PI) / 180;
      const cosA = Math.cos(alphaRad);
      const sinA = Math.sin(alphaRad);

      const px = DrawingUtils.project3D([100, 0, 0], center, tilt);
      expect(px[0]).toBeCloseTo(center[0] + 100 * cosA, 4);
      expect(px[1]).toBeCloseTo(center[1] + 100 * sinA, 4);

      const py = DrawingUtils.project3D([0, 100, 0], center, tilt);
      expect(py[0]).toBeCloseTo(center[0] - 100 * cosA, 4);
      expect(py[1]).toBeCloseTo(center[1] + 100 * sinA, 4);

      // Default / Delta (isZUp = false): +Z points straight down on screen
      const pzDown = DrawingUtils.project3D([0, 0, 100], center, tilt, false);
      expect(pzDown[0]).toBeCloseTo(center[0], 4);
      expect(pzDown[1]).toBeCloseTo(center[1] + 100, 4);

      // Serial DH (isZUp = true): +Z points straight up on screen
      const pzUp = DrawingUtils.project3D([0, 0, 100], center, tilt, true);
      expect(pzUp[0]).toBeCloseTo(center[0], 4);
      expect(pzUp[1]).toBeCloseTo(center[1] - 100, 4);
    });

    it('computes unit tangent that aligns with numerical derivative', () => {
      const tangent = DrawingUtils.getTangentOn3DArc('x', 50, 45, 15);
      const len = Math.hypot(tangent[0], tangent[1]);
      expect(len).toBeCloseTo(1, 4);

      // Compare with numerical secant step
      const p1 = DrawingUtils.getPointOn3DArc('x', [0, 0, 0], 50, 45, [0, 0], 15);
      const p2 = DrawingUtils.getPointOn3DArc('x', [0, 0, 0], 50, 45.1, [0, 0], 15);
      const numDx = p2[0] - p1[0];
      const numDy = p2[1] - p1[1];
      const numLen = Math.hypot(numDx, numDy);

      expect(tangent[0]).toBeCloseTo(numDx / numLen, 2);
      expect(tangent[1]).toBeCloseTo(numDy / numLen, 2);
    });

    it('renders on canvas context without throwing', () => {
      const axes = createWorldJogAxes('XYZRxyz');
      const mockCtx = {
        save: vi.fn(),
        restore: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        stroke: vi.fn(),
        fill: vi.fn(),
        arc: vi.fn(),
        closePath: vi.fn(),
        setLineDash: vi.fn(),
        fillText: vi.fn()
      } as any;

      expect(() => {
        axes.forEach(a => a.draw(mockCtx));
      }).not.toThrow();
    });

    it('offsets RZ label so it does not draw over the vertical Z axis', () => {
      // 1) Serial DH (XYZRxyz, isZUp = true): inter-axis RZ arc in XY plane corner (textX > 210, textY > 250)
      const serialAxes = createWorldJogAxes('XYZRxyz', { canvasWidth: 400, canvasHeight: 400 });
      const serialRz = serialAxes.find(a => a.name === 'rz') as Simple3DArcAxis;
      expect(serialRz).toBeDefined();

      let drawnText = '';
      let textX = 0;
      let textY = 0;
      const mockCtxSerial = {
        fillText: vi.fn((txt: string, x: number, y: number) => {
          drawnText = txt;
          textX = x;
          textY = y;
        })
      } as any;

      serialRz.drawLabel(mockCtxSerial);
      expect(drawnText).toBe('RZ');
      expect(textX).toBeGreaterThan(210);
      expect(textY).toBeGreaterThan(250);

      // 2) Delta (XYZRz, isZUp = false): label shifted right (> 210) and positioned in lower region (> 320)
      const deltaAxes = createWorldJogAxes('XYZRz', { canvasWidth: 400, canvasHeight: 400 });
      const deltaRz = deltaAxes.find(a => a.name === 'rz') as Simple3DArcAxis;
      expect(deltaRz).toBeDefined();

      const mockCtxDelta = {
        fillText: vi.fn((txt: string, x: number, y: number) => {
          drawnText = txt;
          textX = x;
          textY = y;
        })
      } as any;

      deltaRz.drawLabel(mockCtxDelta);
      expect(drawnText).toBe('RZ');
      expect(textX).toBeGreaterThan(210);
      expect(textY).toBeGreaterThan(320);
    });

    it('computes outward 2D arrow direction aligning with curve tangent for 3D arcs', () => {
      const axes = createWorldJogAxes('XYZRxyz');
      const rotAxes = axes.filter(a => a instanceof Simple3DArcAxis) as Simple3DArcAxis[];
      expect(rotAxes).toHaveLength(3);

      for (const axis of rotAxes) {
        const { startAngle, endAngle } = axis.params;
        const arcDir = endAngle >= startAngle ? 1 : -1;

        // Check start tip: outward direction is P(start) - P(start + arcDir * delta)
        const startDir = axis.getArrowDirection(startAngle, true);
        const startLen = Math.hypot(startDir[0], startDir[1]);
        expect(startLen).toBeCloseTo(1, 4);

        const pStart = axis.getPositionAtAngle(startAngle);
        const pStartInside = axis.getPositionAtAngle(startAngle + arcDir * 0.5);
        const expectedStartDx = pStart[0] - pStartInside[0];
        const expectedStartDy = pStart[1] - pStartInside[1];
        const expectedStartLen = Math.hypot(expectedStartDx, expectedStartDy);
        expect(startDir[0]).toBeCloseTo(expectedStartDx / expectedStartLen, 4);
        expect(startDir[1]).toBeCloseTo(expectedStartDy / expectedStartLen, 4);

        // Check end tip: outward direction is P(end) - P(end - arcDir * delta)
        const endDir = axis.getArrowDirection(endAngle, false);
        const endLen = Math.hypot(endDir[0], endDir[1]);
        expect(endLen).toBeCloseTo(1, 4);

        const pEnd = axis.getPositionAtAngle(endAngle);
        const pEndInside = axis.getPositionAtAngle(endAngle - arcDir * 0.5);
        const expectedEndDx = pEnd[0] - pEndInside[0];
        const expectedEndDy = pEnd[1] - pEndInside[1];
        const expectedEndLen = Math.hypot(expectedEndDx, expectedEndDy);
        expect(endDir[0]).toBeCloseTo(expectedEndDx / expectedEndLen, 4);
        expect(endDir[1]).toBeCloseTo(expectedEndDy / expectedEndLen, 4);
      }
    });

    it('computes outward 2D arrow direction aligning with curve tangent for tilted circle axes', () => {
      const axes = createWorldJogAxes('XYZRxyz', { mode: 'tiltedCircle' });
      const rotAxes = axes.filter(a => a instanceof SimpleTiltedCircleAxis) as SimpleTiltedCircleAxis[];
      expect(rotAxes).toHaveLength(3);

      for (const axis of rotAxes) {
        const { startAngle, endAngle } = axis.params;
        const arcDir = endAngle >= startAngle ? 1 : -1;

        const startDir = axis.getArrowDirection(startAngle, true);
        const startLen = Math.hypot(startDir[0], startDir[1]);
        expect(startLen).toBeCloseTo(1, 4);

        const pStart = axis.getPositionAtAngle(startAngle);
        const pStartInside = axis.getPositionAtAngle(startAngle + arcDir * 0.5);
        const expectedStartDx = pStart[0] - pStartInside[0];
        const expectedStartDy = pStart[1] - pStartInside[1];
        const expectedStartLen = Math.hypot(expectedStartDx, expectedStartDy);
        expect(startDir[0]).toBeCloseTo(expectedStartDx / expectedStartLen, 4);
        expect(startDir[1]).toBeCloseTo(expectedStartDy / expectedStartLen, 4);

        const endDir = axis.getArrowDirection(endAngle, false);
        const endLen = Math.hypot(endDir[0], endDir[1]);
        expect(endLen).toBeCloseTo(1, 4);

        const pEnd = axis.getPositionAtAngle(endAngle);
        const pEndInside = axis.getPositionAtAngle(endAngle - arcDir * 0.5);
        const expectedEndDx = pEnd[0] - pEndInside[0];
        const expectedEndDy = pEnd[1] - pEndInside[1];
        const expectedEndLen = Math.hypot(expectedEndDx, expectedEndDy);
        expect(endDir[0]).toBeCloseTo(expectedEndDx / expectedEndLen, 4);
        expect(endDir[1]).toBeCloseTo(expectedEndDy / expectedEndLen, 4);
      }
    });
  });
});
