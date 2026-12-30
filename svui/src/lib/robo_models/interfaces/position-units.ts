import type { RobotPosition } from './robot_model';
import type { WorldType } from '$lib/types/config.types';

const RADIANS_PER_DEGREE = Math.PI / 180;

export const degreesToRadians = (degrees: number): number => degrees * RADIANS_PER_DEGREE;
export const radiansToDegrees = (radians: number): number => radians / RADIANS_PER_DEGREE;

/** Convert the controller's world_type-shaped, degree-based pose to the internal XYZ/RxRyRz-radian form. */
export function fromExternalPosition(worldPos: number[], jointAngles: number[], timestamp: number): RobotPosition {
  const [x = 0, y = 0, z = 0] = worldPos;
  let rx = 0, ry = 0, rz = 0;
  if (worldPos.length === 4) rz = degreesToRadians(worldPos[3]);
  else if (worldPos.length >= 6) [rx, ry, rz] = worldPos.slice(3, 6).map(degreesToRadians) as [number, number, number];
  return {
    worldPos: [x, y, z, rx, ry, rz],
    jointAngles: jointAngles.map(degreesToRadians),
    timestamp
  };
}

/** Convert an internal canonical pose to the controller's world_type-shaped, degree-based pose. */
export function toExternalWorldPosition(position: RobotPosition, worldType: WorldType): number[] {
  const [x, y, z, rx, ry, rz] = position.worldPos;
  if (worldType === 'XYZ') return [x, y, z];
  if (worldType === 'XYZRz') return [x, y, z, radiansToDegrees(rz)];
  return [x, y, z, radiansToDegrees(rx), radiansToDegrees(ry), radiansToDegrees(rz)];
}
