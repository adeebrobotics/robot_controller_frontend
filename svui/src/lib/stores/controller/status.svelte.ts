/**
 * Controller Status Store
 * Manages comprehensive controller status tracking including position, servo status, and alarms
 */
import { logger } from '$lib/utils/logger';
import type { StatusData, AxisStatus, GroupStatus } from '$lib/api/types/common';
import type { RobotPosition } from '$lib/robo_models/interfaces/robot_model';
import { getServerInstance } from '$lib/api/server';
import { isSimulationMode } from '$lib/stores/system/simulation.svelte';
import { getUpdateIntervals } from '$lib/config/intervals';

// Get intervals from centralized config
const intervals = getUpdateIntervals();
const UPDATE_INTERVAL = intervals.position; // Reuse position interval for status updates
const STATUS_UPDATE_THRESHOLD = intervals.positionThreshold; // Reuse threshold

/**
 * Extract position data from StatusData for backward compatibility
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

/**
 * Create the controller status store
 */
export function createControllerStatusStore() {
  // Private reactive state
  let _currentStatus = $state<StatusData | null>(null);
  let _selectedGroupIndex = $state<number>(0);
  
  // Private variables (not reactive)
  let statusTrackingInterval: number | null = null;
  let lastStatusUpdateTime = 0; // Track last successful status update
  let pendingStatusRequest = false; // Prevent duplicate API calls
  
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
    logger.debug('Controller status updated');
  }
  
  /**
   * Set the selected group index
   */
  function setSelectedGroupIndex(index: number): void {
    _selectedGroupIndex = index;
    logger.debug(`Selected group index set to: ${index}`);
  }
  
  /**
   * Start status tracking
   * This will periodically update the status based on the mode:
   * - Simulation mode: Use mock status data
   * - Connected mode: Get real status from server via getStatusInst
   */
  function startStatusTracking(): void {
    logger.info("startStatusTracking: Starting controller status tracking");
    if (statusTrackingInterval) return;
    
    // Reset tracking state to ensure first update happens immediately
    lastStatusUpdateTime = 0;
    pendingStatusRequest = false;
    
    // Start the interval to update status periodically
    statusTrackingInterval = setInterval(async () => {
      try {
        if (isSimulationMode()) {
          // ✅ Simulation mode: Use mock status data
          const mockStatus: StatusData = {
            rslt: 0,
            done: true,
            timestamp: Date.now(),
            axes_status: [
              { curr_pos: 0, alarms: [], servo_on: true },
              { curr_pos: 0, alarms: [], servo_on: true },
              { curr_pos: 0, alarms: [], servo_on: true },
              { curr_pos: 0, alarms: [], servo_on: true }
            ],
            groups_status: [
              {
                curr_joint_pos: [0, 0, 0, 0],
                curr_world_pos: [0, 0, 0, 0],
                alarms: [],
                servo_on: true
              }
            ]
          };
          updateStatus(mockStatus);
          lastStatusUpdateTime = Date.now();
        } else {
          // ✅ Connected mode: Smart status updates with timing logic
          const now = Date.now();
          
          // Only request if within threshold AND no pending request
          if ((now - lastStatusUpdateTime) > STATUS_UPDATE_THRESHOLD && !pendingStatusRequest) {
            pendingStatusRequest = true;
            logger.debug('Requesting status from server');
            try {
              const server = getServerInstance();
              const response = await server.getStatusInst();
              
              if (response.success && response.data) {
                // Only update if timestamp is newer than current status
                if (!_currentStatus || response.data.timestamp! > (_currentStatus.timestamp || 0)) {
                  updateStatus(response.data);
                  lastStatusUpdateTime = response.data.timestamp || Date.now();
                  logger.debug(`Status updated with timestamp: ${response.data.timestamp}`);
                } else {
                  logger.debug(`Skipped status update - timestamp not newer: ${response.data.timestamp} <= ${_currentStatus.timestamp}`);
                }
              } else {
                logger.warn('Failed to get status from server:', response.error);
              }
            } finally {
              pendingStatusRequest = false;
            }
          }
        }
      } catch (error) {
        pendingStatusRequest = false;
        logger.error('Failed to update controller status:', error);
      }
    }, UPDATE_INTERVAL) as unknown as number;
    
    logger.info(`Controller status tracking started - Mode: ${isSimulationMode() ? 'Simulation' : 'Connected'}`);
  }
  
  /**
   * Stop status tracking
   */
  function stopStatusTracking(): void {
    if (statusTrackingInterval) {
      clearInterval(statusTrackingInterval);
      statusTrackingInterval = null;
      
      // Reset tracking state
      lastStatusUpdateTime = 0;
      pendingStatusRequest = false;
      
      logger.info('Controller status tracking stopped');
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
    startStatusTracking,
    stopStatusTracking,
    getAxisStatus,
    getGroupStatus,
    areAllAxesServoEnabled,
    hasAnyAxisAlarms,
    getPositionData // Backward compatibility method
  };
}

// Create and export the controller status store instance
export const controllerStatus = createControllerStatusStore();

logger.debug('Controller status store created');
