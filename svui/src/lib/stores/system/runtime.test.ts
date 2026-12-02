import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  telemetry: { getStatusInst: vi.fn() },
  controllerStatus: {
    currentStatus: vi.fn(),
    updateStatus: vi.fn(),
  },
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
  uiConfig: {
    polling: { initialTracking: false },
  },
}));

vi.mock('$lib/services/api-runtime', () => ({
  getServerInstance: () => ({ telemetry: mocks.telemetry }),
}));
vi.mock('$lib/stores/controller/runtime/status.svelte', () => ({
  controllerStatus: mocks.controllerStatus,
}));
vi.mock('$lib/config/intervals', () => ({
  getUpdateIntervals: () => ({
    position: 20,
    statusTracking: 50,
    statusStaleTimeout: 100,
  }),
}));
vi.mock('$lib/utils/logger', () => ({ logger: mocks.logger }));
vi.mock('$lib/stores/system/ui-config.svelte', () => ({ uiConfig: mocks.uiConfig }));

import {
  isPositionTracking,
  positionUpdatedAt,
  startInitialPositionTracking,
  startPositionTracking,
  startStatusTracking,
  statusHealth,
  stopPositionTracking,
  stopStatusTracking,
} from './runtime.svelte';

function statusResponse(timestamp: number) {
  return {
    success: true,
    data: {
      done: true,
      rslt: 0,
      timestamp,
      axes_status: [],
      groups_status: [],
      isStale: false,
    },
  };
}

describe('system runtime telemetry scheduler', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    mocks.uiConfig.polling.initialTracking = false;
    mocks.controllerStatus.currentStatus.mockReturnValue(null);
  });

  afterEach(() => {
    stopPositionTracking();
    stopStatusTracking();
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('uses one adaptive poll cadence for status and position tracking', async () => {
    let timestamp = 0;
    mocks.telemetry.getStatusInst.mockImplementation(async () => statusResponse(++timestamp));

    startStatusTracking();
    await vi.advanceTimersByTimeAsync(0);
    expect(mocks.telemetry.getStatusInst).toHaveBeenCalledTimes(1);
    expect(statusHealth.current).toBe('connected');
    expect(positionUpdatedAt.current).toBeNull();

    await vi.advanceTimersByTimeAsync(49);
    expect(mocks.telemetry.getStatusInst).toHaveBeenCalledTimes(1);

    startPositionTracking();
    await vi.advanceTimersByTimeAsync(0);
    expect(isPositionTracking.current).toBe(true);
    expect(mocks.telemetry.getStatusInst).toHaveBeenCalledTimes(2);
    expect(positionUpdatedAt.current).toBe(2);

    await vi.advanceTimersByTimeAsync(19);
    expect(mocks.telemetry.getStatusInst).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(mocks.telemetry.getStatusInst).toHaveBeenCalledTimes(3);

    stopPositionTracking();
    expect(positionUpdatedAt.current).toBeNull();
    await vi.advanceTimersByTimeAsync(49);
    expect(mocks.telemetry.getStatusInst).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(1);
    expect(mocks.telemetry.getStatusInst).toHaveBeenCalledTimes(4);
  });

  it('does not start another telemetry request while the shared request is pending', async () => {
    let resolveRequest!: (value: ReturnType<typeof statusResponse>) => void;
    mocks.telemetry.getStatusInst.mockImplementation(() => new Promise((resolve) => {
      resolveRequest = resolve;
    }));

    startStatusTracking();
    await vi.advanceTimersByTimeAsync(0);
    expect(mocks.telemetry.getStatusInst).toHaveBeenCalledTimes(1);

    startPositionTracking();
    await vi.advanceTimersByTimeAsync(0);
    expect(mocks.telemetry.getStatusInst).toHaveBeenCalledTimes(1);

    resolveRequest(statusResponse(1));
    await vi.advanceTimersByTimeAsync(0);
    expect(mocks.telemetry.getStatusInst).toHaveBeenCalledTimes(1);
  });

  it('starts position tracking after initialization only when configured', () => {
    startInitialPositionTracking();
    expect(isPositionTracking.current).toBe(false);

    mocks.uiConfig.polling.initialTracking = true;
    startInitialPositionTracking();
    expect(isPositionTracking.current).toBe(true);
  });
});
