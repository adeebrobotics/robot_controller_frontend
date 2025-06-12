import type { Orientation } from '../interfaces/orientation';
import type { RobotPartOrientations } from '../interfaces/robot_model';

/**
 * ARC1000-specific part orientations for 3D visualization
 */
export interface ARC1000PartOrientations extends RobotPartOrientations {
  // ARC1000-specific part orientations
  upperPlate: Orientation;
  upperArms: Orientation[];      // 3 upper arms
  lowerArms: Orientation[];      // 6 lower arms (3 pairs)
  lowerPlate: Orientation;
  upperRz?: Orientation;         // Optional Z-rotation parts
  lowerRz?: Orientation;
} 