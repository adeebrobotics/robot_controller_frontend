// stores/system/runtime.svelte.ts
//
// One telemetry poller updates controller status and connection health.
// Position tracking is user-controlled and increases the poll frequency; only
// those polls update `positionUpdatedAt` to gate 3D visualization updates.
import { logger } from '$lib/utils/logger';
import { controllerStatus } from '$lib/stores/controller/runtime/status.svelte';
import { getServerInstance } from '$lib/services/api-runtime';
import { getUpdateIntervals } from '$lib/config/intervals';
import type { StatusData } from '$lib/api/types/common';

const intervals = getUpdateIntervals();
const POSITION_UPDATE_INTERVAL = intervals.position;
const STATUS_TRACKING_INTERVAL = intervals.statusTracking;
const STATUS_STALE_TIMEOUT = intervals.statusStaleTimeout;

// Position tracking is user-controlled, but shares the status poller's request.
let _isPositionTracking = $state(false);
let _positionUpdatedAt = $state<number | null>(null);

// Status tracking stays active; its cadence speeds up while position tracking is enabled.
let _isStatusTrackingRunning = $state(false);
let _statusHealth = $state<'connected' | 'disconnected' | 'stale'>('disconnected');
let statusPollTimeout: number | null = null;
let lastStatusUpdateTime = 0;
let statusRequestPending = false;

export const isPositionTracking = { get current() { return _isPositionTracking; } };
export const positionUpdatedAt = { get current() { return _positionUpdatedAt; } };

export const isStatusTrackingRunning = { get current() { return _isStatusTrackingRunning; } };
export const statusHealth = { get current() { return _statusHealth; } };

function pollInterval(): number {
  return _isPositionTracking ? POSITION_UPDATE_INTERVAL : STATUS_TRACKING_INTERVAL;
}

function scheduleStatusPoll(delay = pollInterval()): void {
  if (!_isStatusTrackingRunning) return;
  if (statusPollTimeout !== null) clearTimeout(statusPollTimeout);
  statusPollTimeout = setTimeout(() => {
    statusPollTimeout = null;
    void pollStatus();
  }, delay) as unknown as number;
}

function updateHealthAfterFailure(now: number): void {
  _statusHealth = lastStatusUpdateTime > 0 && now - lastStatusUpdateTime > STATUS_STALE_TIMEOUT
    ? 'stale'
    : 'disconnected';
}

function updateHealthFromCachedData(now: number): void {
  if (lastStatusUpdateTime === 0) {
    _statusHealth = 'disconnected';
  } else {
    _statusHealth = now - lastStatusUpdateTime > STATUS_STALE_TIMEOUT ? 'stale' : 'connected';
  }
}

async function pollStatus(): Promise<void> {
  if (!_isStatusTrackingRunning || statusRequestPending) return;
  statusRequestPending = true;

  try {
    const response = await getServerInstance().telemetry.getStatusInst();
    const now = Date.now();

    if (!response.success) {
      logger.warn('Status tracking failed to get status from server:', response.error);
      updateHealthAfterFailure(now);
      return;
    }

    const data = response.data as StatusData;
    const prev = controllerStatus.currentStatus();
    const timestamp = data.timestamp ?? now;
    if (!prev || timestamp > (prev.timestamp ?? 0)) {
      controllerStatus.updateStatus(data);
    }

    if (data.isStale) {
      updateHealthFromCachedData(now);
      return;
    }

    lastStatusUpdateTime = now;
    _statusHealth = 'connected';
    if (_isPositionTracking) _positionUpdatedAt = timestamp;
  } catch (error) {
    logger.error('Status tracking failed to update controller status:', error);
    updateHealthAfterFailure(Date.now());
  } finally {
    statusRequestPending = false;
    scheduleStatusPoll();
  }
}

// Start the single telemetry poller. It remains active for health monitoring.
export function startStatusTracking(): void {
  if (_isStatusTrackingRunning) return;
  _isStatusTrackingRunning = true;
  lastStatusUpdateTime = 0;
  _statusHealth = 'disconnected';
  scheduleStatusPoll(0);
  logger.info('Status tracking started');
}

export function stopStatusTracking(): void {
  _isStatusTrackingRunning = false;
  _isPositionTracking = false;
  _positionUpdatedAt = null;
  if (statusPollTimeout !== null) {
    clearTimeout(statusPollTimeout);
    statusPollTimeout = null;
  }
}

export function startPositionTracking(): void {
  if (_isPositionTracking) return;
  _isPositionTracking = true;
  _positionUpdatedAt = null;
  if (_isStatusTrackingRunning) scheduleStatusPoll(0);
  else startStatusTracking();
  logger.info('Position tracking started');
}

export function stopPositionTracking(): void {
  if (!_isPositionTracking) return;
  _isPositionTracking = false;
  _positionUpdatedAt = null;
  scheduleStatusPoll();
  logger.info('Position tracking stopped');
}

export function togglePositionTracking(): void {
  if (_isPositionTracking) stopPositionTracking();
  else startPositionTracking();
}
