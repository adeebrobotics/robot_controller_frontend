/**
 * Controller Status Store
 * Manages comprehensive controller status tracking including position, servo status, and alarms
 */
import { logger } from '$lib/utils/logger';
import type { StatusData, AxisStatus, GroupStatus } from '$lib/api/types/common';
import type { RobotPosition } from '$lib/robo_models/interfaces/robot_model';
import { fromExternalPosition } from '$lib/robo_models/interfaces/position-units';


/**
 * Imperative listener registry for position-change events.
 *
 * Reactive consumers (jog panel, AxisSlider, etc.) read position via the
 * `_currentPosition` $derived. The imperative path exists for non-reactive
 * consumers (e.g. the 3D visualizer's render loop) that want to do work in
 * the same tick the status flips, without paying for a fresh $effect slot.
 */
type PositionListener = (pos: RobotPosition | null) => void;
const _positionListeners = new Set<PositionListener>();

/**
 * Subscribe to position changes. Returns an unsubscribe function.
 */
export function onPositionChange(listener: PositionListener): () => void {
  _positionListeners.add(listener);
  return () => {
    _positionListeners.delete(listener);
  };
}

/**
 * Compare two RobotPosition snapshots for geometric and joint equality.
 * Ignores client/server timestamp fields to avoid triggering listeners on unchanged telemetry.
 */
function isPositionEqual(a: RobotPosition | null, b: RobotPosition | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (!a.worldPos || !b.worldPos || !a.jointAngles || !b.jointAngles) return false;
  if (a.worldPos.length !== b.worldPos.length || a.jointAngles.length !== b.jointAngles.length) {
    return false;
  }
  const EPSILON = 1e-5;
  for (let i = 0; i < a.worldPos.length; i++) {
    if (Math.abs(a.worldPos[i] - b.worldPos[i]) > EPSILON) return false;
  }
  for (let i = 0; i < a.jointAngles.length; i++) {
    if (Math.abs(a.jointAngles[i] - b.jointAngles[i]) > EPSILON) return false;
  }
  return true;
}

/**
 * Extract position data from StatusData for backward compatibility
 */
function extractPositionFromStatus(status: StatusData, groupIndex: number): RobotPosition | null {
  // During startup/config reload the status poller can briefly receive a
  // snapshot before the controller has populated its groups. This is an
  // expected race; avoid logging it as an invalid index until groups exist.
  if (!status.groups_status?.length) {
    return null;
  }
  if (groupIndex < 0 || groupIndex >= status.groups_status.length) {
    logger.warn(`Invalid group index ${groupIndex} for status data`);
    return null;
  }
  
  const groupStatus = status.groups_status[groupIndex];
  return fromExternalPosition(groupStatus.curr_world_pos, groupStatus.curr_joint_pos, status.timestamp || Date.now());
}

/**
 * Create the controller status store
 */
export function createControllerStatusStore() {
  // Private reactive state
  let _currentStatus = $state<StatusData | null>(null);
  let _selectedGroupIndex = $state<number>(0);
  let _lastEmittedPosition: RobotPosition | null = null;
  

  // Computed position data for backward compatibility
  const _currentPosition = $derived.by(() => {
    if (!_currentStatus) return null;
    return extractPositionFromStatus(_currentStatus, _selectedGroupIndex);
  });
  
  // Computed servo status for all axes
  const _axesServoStatus = $derived.by(() => {
    if (!_currentStatus?.axes_status) return [];
    return _currentStatus.axes_status.map(axis => axis.servo_on);
  });
  
  // Computed alarm status for all axes
  const _axesAlarmStatus = $derived.by(() => {
    if (!_currentStatus?.axes_status) return [];
    return _currentStatus.axes_status.map(axis => axis.alarms);
  });
  
  // Computed servo status for selected group
  const _groupServoStatus = $derived.by(() => {
    if (!_currentStatus?.groups_status || _selectedGroupIndex >= _currentStatus.groups_status.length) {
      return false;
    }
    return _currentStatus.groups_status[_selectedGroupIndex].servo_on;
  });
  
  // Computed alarm status for selected group
  const _groupAlarmStatus = $derived.by(() => {
    if (!_currentStatus?.groups_status || _selectedGroupIndex >= _currentStatus.groups_status.length) {
      return [];
    }
    return _currentStatus.groups_status[_selectedGroupIndex].alarms;
  });
  
  /**
   * Update the current status
   */
  function updateStatus(status: StatusData): void {
    _currentStatus = status;
    // Notify imperative position subscribers only when position coordinates or joint angles actually change.
    // The reactive $derived consumers pick this up via the proxy on _currentStatus;
    // non-reactive consumers (3D renderer, kinematics cache) get the snapshot here without
    // waking render loops or recomputing kinematics on unchanged telemetry.
    const newPos = status
      ? extractPositionFromStatus(status, _selectedGroupIndex)
      : null;
    if (!isPositionEqual(newPos, _lastEmittedPosition)) {
      _lastEmittedPosition = newPos;
      _positionListeners.forEach((cb) => cb(newPos));
    }
    logger.debug('Controller status updated');
  }
  
  /**
   * Set the selected group index
   */
  function setSelectedGroupIndex(index: number): void {
    if (_selectedGroupIndex !== index) {
      _selectedGroupIndex = index;
      _lastEmittedPosition = null;
      if (_currentStatus) {
        const newPos = extractPositionFromStatus(_currentStatus, _selectedGroupIndex);
        _lastEmittedPosition = newPos;
        _positionListeners.forEach((cb) => cb(newPos));
      }
      logger.debug(`Selected group index set to: ${index}`);
    }
  }
  

  /**
   * Get axis status by index
   */
  function getAxisStatus(axisIndex: number): AxisStatus | null {
    if (!_currentStatus?.axes_status || axisIndex >= _currentStatus.axes_status.length) {
      return null;
    }
    return _currentStatus.axes_status[axisIndex];
  }
  
  /**
   * Get group status by index
   */
  function getGroupStatus(groupIndex: number): GroupStatus | null {
    if (!_currentStatus?.groups_status || groupIndex >= _currentStatus.groups_status.length) {
      return null;
    }
    return _currentStatus.groups_status[groupIndex];
  }
  
  /**
   * Check if all axes have servos enabled
   */
  function areAllAxesServoEnabled(): boolean {
    if (!_currentStatus?.axes_status) return false;
    return _currentStatus.axes_status.every(axis => axis.servo_on);
  }
  
  /**
   * Check if any axis has alarms
   */
  function hasAnyAxisAlarms(): boolean {
    if (!_currentStatus?.axes_status) return false;
    return _currentStatus.axes_status.some(axis => axis.alarms.length > 0);
  }
  
  /**
   * Get position data for backward compatibility with position store
   */
  function getPositionData(groupIndex?: number): RobotPosition | null {
    if (!_currentStatus) return null;
    const targetGroupIndex = groupIndex ?? _selectedGroupIndex;
    return extractPositionFromStatus(_currentStatus, targetGroupIndex);
  }
  
  /**
   * Reset the store state (primarily for tests / lifecycle reset)
   */
  function reset(): void {
    _currentStatus = null;
    _selectedGroupIndex = 0;
    _lastEmittedPosition = null;
  }

  // Return the public API
  return {
    // Readonly state exports
    currentStatus: () => _currentStatus,
    currentPosition: () => _currentPosition, // Backward compatibility
    selectedGroupIndex: () => _selectedGroupIndex,
    axesServoStatus: () => _axesServoStatus,
    axesAlarmStatus: () => _axesAlarmStatus,
    groupServoStatus: () => _groupServoStatus,
    groupAlarmStatus: () => _groupAlarmStatus,
    
    // Methods
    updateStatus,
    setSelectedGroupIndex,
    getAxisStatus,
    getGroupStatus,
    areAllAxesServoEnabled,
    hasAnyAxisAlarms,
    getPositionData, // Backward compatibility method
    reset
  };
}

// Create and export the controller status store instance
export const controllerStatus = createControllerStatusStore();
