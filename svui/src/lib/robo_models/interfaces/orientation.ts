import { Vector3, Quaternion } from 'three';

/**
 * Represents the position and orientation of a robot part in 3D space.
 * This interface is used across all robot models to define how parts are positioned
 * and oriented in the 3D scene.
 */
export interface Orientation {
    /** Origin/position of the part in world coordinates */
    o: Vector3;
    
    /** Rotation of the part as a quaternion */
    R: Quaternion;
}