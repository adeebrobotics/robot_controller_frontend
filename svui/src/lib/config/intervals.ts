import { getEnvironmentInfo } from '$lib/utils/environment';
import { uiConfig } from '$lib/stores/system/ui-config.svelte';

/**
 * Get update intervals based on current environment mode and static UI configuration
 */
export function getUpdateIntervals() {
    const env = getEnvironmentInfo();
    const polling = uiConfig.polling;

    const isSlowMode = env.mode === 'test' || env.mode === 'dev';
    const positionInterval = isSlowMode ? polling.positionDevMs : polling.positionMs;

    return {
        position: positionInterval,
        statusTracking: polling.statusTrackingMs,
        statusStaleTimeout: polling.statusStaleTimeoutMs
    };
}
