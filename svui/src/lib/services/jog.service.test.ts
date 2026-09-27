import { describe, it, expect, vi, beforeEach } from 'vitest';
import { jogService, parseAxisIndex, AXIS_INDEX_MAP } from './jog.service';
import { motionService } from './motion.service';

vi.mock('./motion.service', () => ({
  motionService: {
    axisMoveRelative: vi.fn().mockResolvedValue({ success: true, data: undefined }),
    axisZero: vi.fn().mockResolvedValue({ success: true, data: undefined }),
    axisMotionDoneWait: vi.fn().mockResolvedValue({ success: true, data: true }),
    groupGetPosition: vi.fn().mockResolvedValue({
      success: true,
      data: {
        jointAngles: [10, 20, 30, 40, 50, 60, 70]
      }
    })
  }
}));

vi.mock('$lib/stores/controller/index.svelte', () => ({
  controllerStore: {
    getAxes: vi.fn().mockReturnValue([
      { linear: false, min_pos: -170, max_pos: 170 },
      { linear: false, min_pos: -120, max_pos: 120 },
      { linear: false, min_pos: -170, max_pos: 170 },
      { linear: false, min_pos: -120, max_pos: 120 },
      { linear: false, min_pos: -170, max_pos: 170 },
      { linear: false, min_pos: -120, max_pos: 120 },
      { linear: false, min_pos: -175, max_pos: 175 }
    ])
  }
}));

describe('jogService and axis resolution for multi-axis robots (KUKA)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('parseAxisIndex', () => {
    it('correctly parses string axis names for Delta robot (0-4)', () => {
      expect(parseAxisIndex('axis0')).toBe(0);
      expect(parseAxisIndex('axis1')).toBe(1);
      expect(parseAxisIndex('axis2')).toBe(2);
      expect(parseAxisIndex('axis3')).toBe(3);
      expect(parseAxisIndex('axis4')).toBe(4);
    });

    it('correctly parses string axis names for KUKA 7-axis robot (5-6)', () => {
      expect(parseAxisIndex('axis5')).toBe(5);
      expect(parseAxisIndex('axis6')).toBe(6);
    });

    it('correctly parses numeric indices', () => {
      expect(parseAxisIndex(0)).toBe(0);
      expect(parseAxisIndex(5)).toBe(5);
      expect(parseAxisIndex(6)).toBe(6);
      expect(parseAxisIndex('5')).toBe(5);
      expect(parseAxisIndex('6')).toBe(6);
    });

    it('returns -1 for invalid inputs', () => {
      expect(parseAxisIndex(-1)).toBe(-1);
      expect(parseAxisIndex('unknown')).toBe(-1);
      expect(parseAxisIndex('')).toBe(-1);
    });
  });

  describe('AXIS_INDEX_MAP proxy', () => {
    it('resolves axis0 through axis6 seamlessly', () => {
      expect(AXIS_INDEX_MAP['axis0']).toBe(0);
      expect(AXIS_INDEX_MAP['axis4']).toBe(4);
      expect(AXIS_INDEX_MAP['axis5']).toBe(5);
      expect(AXIS_INDEX_MAP['axis6']).toBe(6);
    });
  });

  describe('queueAxisMovement with KUKA axes', () => {
    it('successfully dispatches movement for KUKA axis 5 with valid axs_idx', async () => {
      jogService.queueAxisMovement('axis5', 1);

      // Wait for async queue processing
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(motionService.axisMoveRelative).toHaveBeenCalledWith(5, expect.any(Number), 100);
      expect(motionService.axisMotionDoneWait).toHaveBeenCalledWith(5);
    });

    it('successfully dispatches movement for KUKA axis 6 with valid axs_idx', async () => {
      jogService.queueAxisMovement('axis6', -1);

      // Wait for async queue processing
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(motionService.axisMoveRelative).toHaveBeenCalledWith(6, expect.any(Number), 100);
      expect(motionService.axisMotionDoneWait).toHaveBeenCalledWith(6);
    });
  });

  describe('zeroAxis with KUKA axes', () => {
    it('calls axisZero with axisIndex 5 for axis5', async () => {
      await jogService.zeroAxis('axis5');
      expect(motionService.axisZero).toHaveBeenCalledWith(5);
    });

    it('calls axisZero with axisIndex 6 for axis6', async () => {
      await jogService.zeroAxis('axis6');
      expect(motionService.axisZero).toHaveBeenCalledWith(6);
    });
  });

  describe('refreshPosition with 7 axes', () => {
    it('captures positions for all 7 axes', async () => {
      await jogService.refreshPosition();
      let stateSnapshot: any;
      jogService.store.subscribe(s => { stateSnapshot = s; })();

      expect(stateSnapshot.position['axis0']).toBe(10);
      expect(stateSnapshot.position['axis5']).toBe(60);
      expect(stateSnapshot.position['axis6']).toBe(70);
    });
  });
});
