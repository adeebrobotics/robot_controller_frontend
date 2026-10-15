import { systemService } from '$lib/services/system.service';

/**
 * Get update intervals based on current environment mode
 */
export function getUpdateIntervals() {
    const env = systemService.getEnvironmentInfo();

    if (env.mode === 'test') {
        return {
            position: 1000,        // 1s for position tracking
            statusTracking: 5000,  // 5s for status tracking
            statusStaleTimeout: 5500 // 5.5s stale timeout (5s + 0.5s)
        };
    }

    if (env.mode === 'dev') {
        return {
            position: 1000,        // 1000ms (1s) for position tracking in dev mode
            statusTracking: 5000,  // 5s for status tracking
            statusStaleTimeout: 5500 // 5.5s stale timeout (5s + 0.5s)
        };
    }

    // Default intervals for build/release (slower to reduce dropped frames)
    return {
        position: 200,         // 200ms for position tracking
        statusTracking: 5000,  // 5s for status tracking
        statusStaleTimeout: 5500 // 5.5s stale timeout (5s + 0.5s)
    };
}
