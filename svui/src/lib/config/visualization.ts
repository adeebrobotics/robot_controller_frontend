import { uiConfig } from '$lib/stores/system/ui-config.svelte';

/**
 * 3D Visualization Configuration
 *
 * Central configuration file for the 3D scene and robot model visualization.
 * Sourced dynamically from static UI configuration.
 */
export const visualizationConfig = {
    /**
     * Whether to smoothly interpolate robot motion between telemetry snapshots.
     * - true: Smooth display-rate (60/120 Hz) interpolation (Vector3.lerp + Quaternion.slerp), sleeps when idle.
     * - false: Instantaneous discrete pose assignment on each snapshot (0 FPS between updates).
     */
    get enableInterpolation(): boolean {
        return uiConfig.visualization.enableInterpolation;
    },
    set enableInterpolation(value: boolean) {
        uiConfig.visualization.enableInterpolation = value;
    },
    /**
     * Whether to use Draco compressed 3D models (_draco.glb) and the DRACOLoader.
     */
    get useDraco(): boolean {
        return uiConfig.visualization.useDraco;
    },
    set useDraco(value: boolean) {
        uiConfig.visualization.useDraco = value;
    }
};
