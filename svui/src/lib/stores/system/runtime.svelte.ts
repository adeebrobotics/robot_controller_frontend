// stores/system/runtime.svelte.ts
//
// Owns the webui tracking state for both status and position polling.
//
// Status tracking runs continuously at 5s intervals to keep the UI updated
// with basic status (alarms, connections, etc.). It cannot be stopped by the
// user and monitors staleness to detect connection issues.
//
// Position tracking is user-controlled and runs at higher frequency (200ms prod,
// 1000ms dev). It updates the same controllerStatus store but additionally sets
// the `positionUpdatedAt` signal to gate 3D visualization updates.
//
// Both timers call getStatusInst() and update controllerStatus. Only position
// tracking sets positionUpdatedAt. Status tracking monitors staleness and
// exposes statusHealth for connection monitoring.
import { logger } from '$lib/utils/logger';
import { controllerStatus } from '$lib/stores/controller/runtime/status.svelte';
import { getServerInstance } from '$lib/api/server';
import { getUpdateIntervals } from '$lib/config/intervals';
import type { StatusData } from '$lib/api/types/common';

const intervals = getUpdateIntervals();
const POSITION_UPDATE_INTERVAL = intervals.position;
const POSITION_UPDATE_THRESHOLD = intervals.positionThreshold;
const STATUS_TRACKING_INTERVAL = intervals.statusTracking;
const STATUS_STALE_TIMEOUT = intervals.statusStaleTimeout;

// Position tracking state (user-controlled)
let _isPositionTracking = $state(false);
let _positionUpdatedAt = $state<number | null>(null);
let positionTrackingInterval: number | null = null;
let lastPositionUpdateTime = 0;
let pendingPositionRequest = false;

// Status tracking state (automatic, always running)
let _isStatusTrackingRunning = $state(false);
let _statusHealth = $state<'connected' | 'disconnected' | 'stale'>('disconnected');
let statusTrackingInterval: number | null = null;
let lastStatusUpdateTime = 0;
let pendingStatusRequest = false;
let lastStaleCheckTime = 0;

export const isPositionTracking = { get current() { return _isPositionTracking; } };
export const positionUpdatedAt = { get current() { return _positionUpdatedAt; } };

export const isStatusTrackingRunning = { get current() { return _isStatusTrackingRunning; } };
export const statusHealth = { get current() { return _statusHealth; } };

// Start status tracking automatically - cannot be stopped by user
export function startStatusTracking(): void {
  if (_isStatusTrackingRunning) return;
  _isStatusTrackingRunning = true;
  lastStatusUpdateTime = 0;
  pendingStatusRequest = false;
  lastStaleCheckTime = Date.now();
  _statusHealth = 'disconnected';

  statusTrackingInterval = setInterval(async () => {
    try {
      const now = Date.now();
      // Check staleness every tick
      if (lastStatusUpdateTime > 0 && (now - lastStatusUpdateTime) > STATUS_STALE_TIMEOUT) {
        _statusHealth = 'stale';
        return;
      }

      if (pendingStatusRequest) return;
      pendingStatusRequest = true;

      try {
        const server = getServerInstance();
        const response = await server.getStatusInst();

        if (response.success && response.data) {
          const data = response.data as StatusData;
          const prev = controllerStatus.currentStatus();
          if (!prev || (data.timestamp ?? 0) > (prev.timestamp ?? 0)) {
            controllerStatus.updateStatus(data);
            lastStatusUpdateTime = data.timestamp ?? Date.now();
            _statusHealth = 'connected';
          }
        } else {
          logger.warn('Status tracking failed to get status from server:', response.error);
          if (lastStatusUpdateTime > 0 && (now - lastStatusUpdateTime) > STATUS_STALE_TIMEOUT) {
            _statusHealth = 'stale';
          } else {
            _statusHealth = 'disconnected';
          }
        }
      } finally {
        pendingStatusRequest = false;
      }
    } catch (error) {
      pendingStatusRequest = false;
      logger.error('Status tracking failed to update controller status:', error);
      const now = Date.now();
      if (lastStatusUpdateTime > 0 && (now - lastStatusUpdateTime) > STATUS_STALE_TIMEOUT) {
        _statusHealth = 'stale';
      } else {
        _statusHealth = 'disconnected';
      }
    }
  }, STATUS_TRACKING_INTERVAL) as unknown as number;

  logger.info('Status tracking started (5s interval)');
}

export function startPositionTracking(): void {
  if (_isPositionTracking) return;
  _isPositionTracking = true;

  lastPositionUpdateTime = 0;
  pendingPositionRequest = false;

  positionTrackingInterval = setInterval(async () => {
    try {
      const now = Date.now();
      if ((now - lastPositionUpdateTime) <= POSITION_UPDATE_THRESHOLD || pendingPositionRequest) {
        return;
      }
      pendingPositionRequest = true;
      try {
        const server = getServerInstance();
        const response = await server.getStatusInst();

        if (response.success && response.data) {
          const data = response.data as StatusData;
          const prev = controllerStatus.currentStatus();
          if (!prev || (data.timestamp ?? 0) > (prev.timestamp ?? 0)) {
            controllerStatus.updateStatus(data);
            lastPositionUpdateTime = data.timestamp ?? Date.now();
            _positionUpdatedAt = lastPositionUpdateTime;
          }
        } else {
          logger.warn('Position tracking failed to get status from server:', response.error);
        }
      } finally {
        pendingPositionRequest = false;
      }
    } catch (error) {
      pendingPositionRequest = false;
      logger.error('Position tracking failed to update controller status:', error);
    }
  }, POSITION_UPDATE_INTERVAL) as unknown as number;

  logger.info('Position tracking started');
}

export function stopPositionTracking(): void {
  if (!_isPositionTracking) return;
  _isPositionTracking = false;

  if (positionTrackingInterval) {
    clearInterval(positionTrackingInterval);
    positionTrackingInterval = null;
  }
  lastPositionUpdateTime = 0;
  pendingPositionRequest = false;
  _positionUpdatedAt = null;

  logger.info('Position tracking stopped');
}

export function togglePositionTracking(): void {
  if (_isPositionTracking) stopPositionTracking();
  else startPositionTracking();
}
