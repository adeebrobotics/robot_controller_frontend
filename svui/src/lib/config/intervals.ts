import { systemService } from '$lib/services/system.service';

/**
 * Get update intervals based on current environment mode
 */
export function getUpdateIntervals() {
    const env = systemService.getEnvironmentInfo();
    
    if (env.mode === 'test') {
        return {
            position: 1000,        // 1s for position tracking
            apiPolling: 1000,      // 1s for API polling
            services: 1000,        // 1s for service provider polling
            positionThreshold: 800 // 800ms threshold for position updates
        };
    }
    
    if (env.mode === 'dev') {
        return {
            position: 1000,        // 1000ms (1s) for position tracking in dev mode
            apiPolling: 100,       // 100ms for API polling  
            services: 100,         // 100ms for service provider polling
            positionThreshold: 800 // 800ms threshold for position updates
        };
    }
    
    // Default intervals for build/release
    return {
        position: 100,         // 100ms for position tracking
        apiPolling: 100,       // 100ms for API polling  
        services: 100,         // 100ms for service provider polling
        positionThreshold: 250 // 250ms threshold for position updates
    };
}
