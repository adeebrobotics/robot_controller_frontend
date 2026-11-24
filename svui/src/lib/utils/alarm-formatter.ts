/**
 * Alarm code formatting utilities
 * Maps alarm codes to human-readable descriptions
 */

// Common alarm code mappings (can be extended based on actual system documentation)
const ALARM_CODE_DESCRIPTIONS: Record<number, string> = {
  // Motion Control Alarms (100-199)
  101: 'Position Error Exceeded',
  102: 'Velocity Error Exceeded', 
  103: 'Following Error',
  104: 'Motor Overload',
  105: 'Drive Fault',
  
  // Safety Alarms (200-299)
  201: 'Emergency Stop Active',
  202: 'Safety Door Open',
  203: 'Limit Switch Triggered',
  204: 'Collision Detected',
  205: 'Workspace Violation',
  
  // System Alarms (300-399)
  301: 'Communication Error',
  302: 'Power Supply Fault',
  303: 'Temperature Warning',
  304: 'Encoder Fault',
  305: 'Calibration Required',
  
  // EtherCAT Alarms (400-499)
  401: 'EtherCAT Master Error',
  402: 'Slave Communication Lost',
  403: 'Sync Error',
  404: 'PDO Mapping Error',
  
  // User/Application Alarms (500-599)
  501: 'Program Error',
  502: 'Invalid Command',
  503: 'Timeout Error',
  504: 'Resource Busy'
};

// Motion errors use the 0x1000 range; the corresponding alarm codes are offset
// by 0x1000 (for example, 0x1028 -> 0x2028).
const MOTION_ERROR_DESCRIPTIONS: Record<number, string> = {
  0x1001: 'Network communication failed',
  0x1002: 'Invalid axis index',
  0x1003: 'Invalid group index',
  0x1004: 'Invalid conveyor index',
  0x1005: 'Invalid container index',
  0x1006: 'Invalid part index',
  0x1007: 'Invalid camera index',
  0x1008: 'Invalid digital I/O bit offset',
  0x1009: 'Axis does not belong to the group',
  0x100a: 'Motion requested while servo is off',
  0x100b: 'Joint position limit exceeded',
  0x100c: 'Joint velocity limit exceeded',
  0x100d: 'Joint torque limit exceeded',
  0x100e: 'World position limit exceeded',
  0x100f: 'World velocity limit exceeded',
  0x1010: 'World torque limit exceeded',
  0x1011: 'Trajectory segment is too short',
  0x1012: 'Motion is already running',
  0x1013: 'Axis and group commands conflict',
  0x1014: 'Conveyor part was not found',
  0x1015: 'Conveyor speed is not set',
  0x1016: 'Conveyor speed exceeds group speed',
  0x1017: 'Conveyor intercept did not converge',
  0x1018: 'Conveyor trajectory exceeds velocity or acceleration limits',
  0x1019: 'Motion alarm is present',
  0x101a: 'Velocity move is already running',
  0x101b: 'Joint move cannot be appended to this world trajectory',
  0x101c: 'Quick stop is already running',
  0x101d: 'Motion command does not match the current operation',
  0x101e: 'Forward kinematics solution is unreachable',
  0x101f: 'Inverse kinematics did not converge',
  0x1020: 'Inverse kinematics solution is unreachable',
  0x1021: 'Inverse kinematics singularity',
  0x1022: 'No end effector configuration is available',
  0x1023: 'Container fill part type changed before it was full',
  0x1024: 'Container is already full',
  0x1025: 'Container is already empty',
  0x1026: 'Invalid container fill index',
  0x1027: 'Speed percentage cannot be zero',
  0x1028: 'Emergency stop is pressed',
  0x1029: 'Axis internal fault occurred',
  0x102a: 'Calibration letter was not found',
  0x102b: 'Configured camera ID was not found',
  0x102c: 'Configured camera image path is invalid or missing',
  0x102d: 'Controller reset is required',
  0x1fff: 'Unspecified motion error'
};

export function getAlarmDescription(code: number): string {
  const motionErrorCode = code >= 0x2000 ? code - 0x1000 : code;
  return MOTION_ERROR_DESCRIPTIONS[motionErrorCode] ?? ALARM_CODE_DESCRIPTIONS[code] ?? 'Unknown alarm code';
}

/**
 * Format an alarm code into a human-readable description
 */
export function formatAlarmCode(code: number): string {
  const description = getAlarmDescription(code);
  if (description !== 'Unknown alarm code') {
    return `${description} (${code})`;
  }
  
  // Fallback for unknown codes
  return `Alarm Code: ${code}`;
}

/**
 * Get alarm severity based on code range
 */
export function getAlarmSeverity(code: number): 'critical' | 'warning' | 'info' {
  if (code >= 200 && code < 300) {
    return 'critical'; // Safety alarms
  } else if (code >= 100 && code < 200) {
    return 'critical'; // Motion control alarms
  } else if (code >= 300 && code < 400) {
    return 'warning'; // System alarms
  } else {
    return 'info'; // Other alarms
  }
}

/**
 * Get alarm category based on code range
 */
export function getAlarmCategory(code: number): string {
  if (code >= 100 && code < 200) return 'Motion Control';
  if (code >= 200 && code < 300) return 'Safety';
  if (code >= 300 && code < 400) return 'System';
  if (code >= 400 && code < 500) return 'EtherCAT';
  if (code >= 500 && code < 600) return 'Application';
  return 'Unknown';
}
