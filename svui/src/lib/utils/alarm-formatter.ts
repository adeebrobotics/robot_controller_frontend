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

/**
 * Format an alarm code into a human-readable description
 */
export function formatAlarmCode(code: number): string {
  const description = ALARM_CODE_DESCRIPTIONS[code];
  if (description) {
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
