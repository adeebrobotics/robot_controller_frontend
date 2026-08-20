// stores/system/runtime.svelte.ts
//
// Owns the webui tracking state. Components that need to know whether
// status polling is active read `isTracking`; anything that wants to
// start or stop polling must go through `startTracking` / `stopTracking`
// so the flag and the polling stay in sync.
//
// This is the single owner of the getStatusInst polling loop. The
// controllerStatus store remains a pure data store that receives
// updates via `updateStatus()` — it does not manage any intervals.
import { logger } from '$lib/utils/logger';
import { controllerStatus } from '$lib/stores/controller/status.svelte';
import { getServerInstance } from '$lib/api/server';
import { getUpdateIntervals } from '$lib/config/intervals';
import type { StatusData } from '$lib/api/types/common';

const intervals = getUpdateIntervals();
const UPDATE_INTERVAL = intervals.position;
const STATUS_UPDATE_THRESHOLD = intervals.positionThreshold;

// Reactive flag — any component can read this to know if polling is on.
let _isTracking = $state(false);

// Interval bookkeeping (private to this module).
let statusTrackingInterval: number | null = null;
let lastStatusUpdateTime = 0;
let pendingStatusRequest = false;

export const isTracking = { get current() { return _isTracking; } };

export function startTracking(): void {
  if (_isTracking) return;
  _isTracking = true;

  // Reset so the first poll fires on the next interval tick.
  lastStatusUpdateTime = 0;
  pendingStatusRequest = false;

  statusTrackingInterval = setInterval(async () => {
    try {
      const now = Date.now();
      if ((now - lastStatusUpdateTime) <= STATUS_UPDATE_THRESHOLD || pendingStatusRequest) {
        return;
      }
      pendingStatusRequest = true;
      try {
        const server = getServerInstance();
        const response = await server.getStatusInst();

        if (response.success && response.data) {
          // Apply the update only if it's newer than what we have.
          const data = response.data as StatusData;
          // Pull current status from controllerStatus to compare timestamps.
          const prev = controllerStatus.currentStatus();
          if (!prev || (data.timestamp ?? 0) > (prev.timestamp ?? 0)) {
            controllerStatus.updateStatus(data);
            lastStatusUpdateTime = data.timestamp ?? Date.now();
          }
        } else {
          logger.warn('Failed to get status from server:', response.error);
        }
      } finally {
        pendingStatusRequest = false;
      }
    } catch (error) {
      pendingStatusRequest = false;
      logger.error('Failed to update controller status:', error);
    }
  }, UPDATE_INTERVAL) as unknown as number;

  logger.info('Runtime tracking started');
}

export function stopTracking(): void {
  if (!_isTracking) return;
  _isTracking = false;

  if (statusTrackingInterval) {
    clearInterval(statusTrackingInterval);
    statusTrackingInterval = null;
  }
  lastStatusUpdateTime = 0;
  pendingStatusRequest = false;

  logger.info('Runtime tracking stopped');
}

export function toggleTracking(): void {
  if (_isTracking) stopTracking();
  else startTracking();
}
