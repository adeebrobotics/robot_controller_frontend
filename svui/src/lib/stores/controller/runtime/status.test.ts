import { describe, it, expect, vi, beforeEach } from 'vitest';
import { controllerStatus, onPositionChange } from './status.svelte';
import type { StatusData } from '$lib/api/types/common';

function makeStatus(x: number, joint0: number, timestamp: number): StatusData {
  return {
    done: true,
    rslt: 0,
    timestamp,
    axes_status: [
      { curr_pos: 0, servo_on: true, alarms: [] }
    ],
    groups_status: [
      {
        curr_world_pos: [x, 100, 200, 0, 0, 0],
        curr_joint_pos: [joint0, 20, 30],
        servo_on: true,
        alarms: []
      },
      {
        curr_world_pos: [x + 500, 100, 200, 0, 0, 0],
        curr_joint_pos: [joint0 + 45, 20, 30],
        servo_on: true,
        alarms: []
      }
    ],
    isStale: false,
  };
}

describe('controllerStatus position-change gating', () => {
  beforeEach(() => {
    controllerStatus.reset();
  });

  it('notifies listeners on the first status update', () => {
    const listener = vi.fn();
    const unsubscribe = onPositionChange(listener);

    controllerStatus.updateStatus(makeStatus(100, 10, 1000));

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({
      worldPos: [100, 100, 200, 0, 0, 0],
      jointAngles: [10, 20, 30]
    }));

    unsubscribe();
  });

  it('suppresses notifications when subsequent status has identical position but newer timestamp', () => {
    const listener = vi.fn();
    const unsubscribe = onPositionChange(listener);

    // Initial status
    controllerStatus.updateStatus(makeStatus(100, 10, 1000));
    expect(listener).toHaveBeenCalledTimes(1);

    // Unchanged position, fresh client timestamp (e.g. from 200ms poller)
    controllerStatus.updateStatus(makeStatus(100, 10, 1200));
    controllerStatus.updateStatus(makeStatus(100, 10, 1400));
    controllerStatus.updateStatus(makeStatus(100, 10, 1600));

    // Listener must NOT have been called again
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
  });

  it('notifies listeners when coordinates or joint angles change', () => {
    const listener = vi.fn();
    const unsubscribe = onPositionChange(listener);

    controllerStatus.updateStatus(makeStatus(100, 10, 1000));
    expect(listener).toHaveBeenCalledTimes(1);

    // Position moves
    controllerStatus.updateStatus(makeStatus(105, 10, 1200));
    expect(listener).toHaveBeenCalledTimes(2);

    // Joint moves
    controllerStatus.updateStatus(makeStatus(105, 12, 1400));
    expect(listener).toHaveBeenCalledTimes(3);

    unsubscribe();
  });

  it('notifies listeners when switching selected group index', () => {
    const listener = vi.fn();
    const unsubscribe = onPositionChange(listener);

    controllerStatus.updateStatus(makeStatus(100, 10, 1000));
    expect(listener).toHaveBeenCalledTimes(1);

    // Switch to group 1
    controllerStatus.setSelectedGroupIndex(1);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener).toHaveBeenLastCalledWith(expect.objectContaining({
      worldPos: [600, 100, 200, 0, 0, 0],
      jointAngles: [55, 20, 30]
    }));

    unsubscribe();
  });

  it('unsubscribes listeners cleanly', () => {
    const listener = vi.fn();
    const unsubscribe = onPositionChange(listener);

    controllerStatus.updateStatus(makeStatus(200, 20, 2000));
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();

    controllerStatus.updateStatus(makeStatus(300, 30, 2200));
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
