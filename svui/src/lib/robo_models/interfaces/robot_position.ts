/**
 * Base robot position interface
 */
export interface RobotPosition {
  worldPos: [number, number, number];  // [x, y, z] in mm
  jointAngles: number[];               // Joint angles in degrees
  timestamp: number;                   // Unix timestamp
  rz?: number;                         // Optional Z-axis rotation in degrees (for models that support it)
}

/**
 * ARC1000-specific position with rotation
 */
export interface ARC1000Position extends RobotPosition {
  rz: number;  // Z-axis rotation in degrees (required for ARC1000)
} 