/**
 * Robot Types & Models Definition
 * 
 * Kinematic models are selected strictly by RobotType ('Delta' | 'SerialDH').
 * The 3D model asset folder is specified by model_name as an arbitrary string.
 */

// Supported robot kinematic types for 3D visualization and kinematics
export const SUPPORTED_ROBOT_TYPES = ['Delta', 'SerialDH'] as const;
export type RobotType = typeof SUPPORTED_ROBOT_TYPES[number];

// Open string type for robot model folder names
export type RobotModelType = string;

export function isRobotTypeSupported(type: string): type is RobotType {
  return SUPPORTED_ROBOT_TYPES.includes(type as RobotType);
}
