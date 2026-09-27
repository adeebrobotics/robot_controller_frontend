import { describe, it, expect, vi } from 'vitest';
import { getRobotGroupKind, createWorldJogAxes } from './world-jog-layout';
import { SimpleTiltedCircleAxis } from './simple-tilted-circle-axis';
import { DrawingUtils } from '../utils/drawing-utils';
import type { MarkerClickEvent } from './axis-types';

describe('World Jog Layout & Axis Drawing', () => {
  describe('getRobotGroupKind', () => {
    it('identifies SerialDH from group configuration', () => {
      const group = { group_type: { SerialDH: {} } } as any;
      expect(getRobotGroupKind(group)).toBe('SerialDH');
    });

    it('identifies Delta from group configuration', () => {
      const group = { group_type: { Delta: {} } } as any;
      expect(getRobotGroupKind(group)).toBe('Delta');
    });

    it('defaults to Delta when group or group_type is missing', () => {
      expect(getRobotGroupKind(null)).toBe('Delta');
      expect(getRobotGroupKind(undefined)).toBe('Delta');
      expect(getRobotGroupKind({} as any)).toBe('Delta');
    });
  });

  describe('createWorldJogAxes', () => {
    it('creates 4 axes for Delta (XYZ + RZ)', () => {
      const axes = createWorldJogAxes('Delta');
      expect(axes).toHaveLength(4);
      const names = axes.map(a => a.name);
      expect(names).toEqual(['x', 'y', 'z', 'rz']);
    });

    it('creates 6 axes for SerialDH (XYZ + RZ + RX + RY)', () => {
      const axes = createWorldJogAxes('SerialDH');
      expect(axes).toHaveLength(6);
      const names = axes.map(a => a.name);
      expect(names).toEqual(['x', 'y', 'z', 'rz', 'rx', 'ry']);
    });

    it('wires click events correctly to onMarkerClick callback', () => {
      const clickHandler = vi.fn();
      const axes = createWorldJogAxes('SerialDH', undefined, clickHandler);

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
      const axes = createWorldJogAxes('SerialDH', undefined, clickHandler);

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

      const pz = DrawingUtils.project3D([0, 0, 100], center, tilt);
      expect(pz[0]).toBeCloseTo(center[0], 4);
      expect(pz[1]).toBeCloseTo(center[1] + 100, 4);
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
      const axes = createWorldJogAxes('SerialDH');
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
  });
});
