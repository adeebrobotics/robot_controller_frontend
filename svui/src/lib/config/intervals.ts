import { systemService } from '$lib/services/system.service';

/**
 * Get update intervals based on current environment mode
 */
export function getUpdateIntervals() {
    const env = systemService.getEnvironmentInfo();
    
    if (env.mode === 'test') {
        return {
            position: 1000,        // 1s for position tracking
            positionThreshold: 800 // 800ms threshold for position updates
        };
    }
    
    if (env.mode === 'dev') {
        return {
            position: 1000,        // 1000ms (1s) for position tracking in dev mode
            positionThreshold: 800 // 800ms threshold for position updates
        };
    }
    
    // Default intervals for build/release (slower to reduce dropped frames)
    return {
        position: 200,         // 200ms for position tracking
        positionThreshold: 350 // 350ms threshold for position updates
    };
}
