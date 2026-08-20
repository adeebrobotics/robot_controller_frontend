/**
 * Controller Status Store
 *
 * Pure reactive data store for the robot controller's live status. Receives
 * updates via `updateStatus()` and exposes reactive derivations (positions,
 * servo states, alarms). Does NOT manage any polling — that decision lives
 * in the system/runtime store.
 */
import { logger } from '$lib/utils/logger';
import type { StatusData, AxisStatus, GroupStatus } from '$lib/api/types/common';
import type { RobotPosition } from '$lib/robo_models/interfaces/robot_model';

/**
 * Extract position data from StatusData for a given group.
 */
function extractPositionFromStatus(status: StatusData, groupIndex: number): RobotPosition | null {
  if (!status.groups_status || groupIndex >= status.groups_status.length) {
    logger.warn(`Invalid group index ${groupIndex} for status data`);
    return null;
  }

  const groupStatus = status.groups_status[groupIndex];
  return {
    worldPos: groupStatus.curr_world_pos,
    jointAngles: groupStatus.curr_joint_pos,
    timestamp: status.timestamp || Date.now()
  };
}

export function createControllerStatusStore() {
  // Private reactive state
  let _currentStatus = $state<StatusData | null>(null);
  let _selectedGroupIndex = $state<number>(0);

  // Computed position data for the selected group
  const _currentPosition = $derived.by(() => {
    if (!_currentStatus) return null;
    return extractPositionFromStatus(_currentStatus, _selectedGroupIndex);
  });

  // Computed servo / alarm arrays for all axes
  const _axesServoStatus = $derived.by(() => {
    if (!_currentStatus?.axes_status) return [];
    return _currentStatus.axes_status.map(axis => axis.servo_on);
  });

  const _axesAlarmStatus = $derived.by(() => {
    if (!_currentStatus?.axes_status) return [];
    return _currentStatus.axes_status.map(axis => axis.alarms);
  });

  // Computed servo / alarm state for the selected group
  const _groupServoStatus = $derived.by(() => {
    if (!_currentStatus?.groups_status || _selectedGroupIndex >= _currentStatus.groups_status.length) {
      return false;
    }
    return _currentStatus.groups_status[_selectedGroupIndex].servo_on;
  });

  const _groupAlarmStatus = $derived.by(() => {
    if (!_currentStatus?.groups_status || _selectedGroupIndex >= _currentStatus.groups_status.length) {
      return [];
    }
    return _currentStatus.groups_status[_selectedGroupIndex].alarms;
  });

  /**
   * Replace the current status snapshot. Called by the system/runtime
   * store when a new getStatusInst response arrives.
   */
  function updateStatus(status: StatusData): void {
    _currentStatus = status;
    logger.debug('Controller status updated');
  }

  function setSelectedGroupIndex(index: number): void {
    _selectedGroupIndex = index;
    logger.debug(`Selected group index set to: ${index}`);
  }

  function getAxisStatus(axisIndex: number): AxisStatus | null {
    if (!_currentStatus?.axes_status || axisIndex >= _currentStatus.axes_status.length) {
      return null;
    }
    return _currentStatus.axes_status[axisIndex];
  }

  function getGroupStatus(groupIndex: number): GroupStatus | null {
    if (!_currentStatus?.groups_status || groupIndex >= _currentStatus.groups_status.length) {
      return null;
    }
    return _currentStatus.groups_status[groupIndex];
  }

  function areAllAxesServoEnabled(): boolean {
    if (!_currentStatus?.axes_status) return false;
    return _currentStatus.axes_status.every(axis => axis.servo_on);
  }

  function hasAnyAxisAlarms(): boolean {
    if (!_currentStatus?.axes_status) return false;
    return _currentStatus.axes_status.some(axis => axis.alarms.length > 0);
  }

  return {
    // Readonly state exports
    currentStatus: () => _currentStatus,
    currentPosition: () => _currentPosition,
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
    hasAnyAxisAlarms
  };
}

// Create and export the controller status store instance
export const controllerStatus = createControllerStatusStore();
