/**
 * 3D Visualization Configuration
 *
 * Central configuration file for the 3D scene and robot model visualization.
 */
export const visualizationConfig = {
    /**
     * Whether to smoothly interpolate robot motion between telemetry snapshots.
     * - true: Smooth display-rate (60/120 Hz) interpolation (Vector3.lerp + Quaternion.slerp), sleeps when idle.
     * - false: Instantaneous discrete pose assignment on each snapshot (0 FPS between updates).
     */
    enableInterpolation: true,
};
