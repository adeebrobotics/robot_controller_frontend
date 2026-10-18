import { systemService } from '$lib/services/system.service';
import { uiConfig } from './ui-config';

/**
 * Get update intervals based on current environment mode and static UI configuration
 */
export function getUpdateIntervals() {
    const env = systemService.getEnvironmentInfo();
    const polling = uiConfig.polling;

    const isSlowMode = env.mode === 'test' || env.mode === 'dev';
    const positionInterval = isSlowMode ? polling.positionDevMs : polling.positionMs;

    return {
        position: positionInterval,
        statusTracking: polling.statusTrackingMs,
        statusStaleTimeout: polling.statusStaleTimeoutMs
    };
}
