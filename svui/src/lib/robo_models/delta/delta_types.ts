import type { Orientation } from '../interfaces/orientation';
import type { RobotPartOrientations } from '../interfaces/robot_model';

/**
 * Delta-specific part orientations for 3D visualization
 * Individual part naming to match mesh names
 */
export interface DeltaPartOrientations extends RobotPartOrientations {
  // Individual upper arms
  upperArm1: Orientation;
  upperArm2: Orientation;
  upperArm3: Orientation;
  
  // Individual lower arms (3 pairs)
  lowerArm1a: Orientation;
  lowerArm1b: Orientation;
  lowerArm2a: Orientation;
  lowerArm2b: Orientation;
  lowerArm3a: Orientation;
  lowerArm3b: Orientation;
  
  // Base and platform
  base: Orientation;
  platform: Orientation;
  
  // Optional Z-rotation parts
  upperRz: Orientation;
  lowerRz: Orientation;
} 