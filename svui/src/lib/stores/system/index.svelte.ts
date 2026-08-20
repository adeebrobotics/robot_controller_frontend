// Re-export existing system stores
export { 
    connectionStatus,
    connection,
} from './connection.svelte';
export { isPositionTracking, positionUpdatedAt, startPositionTracking, stopPositionTracking, togglePositionTracking, isStatusTrackingRunning, statusHealth, startStatusTracking } from './runtime.svelte';
export { ui } from './ui.svelte';
export { apiStore } from './api.svelte';

// New system environment and version store
import { systemService, type EnvironmentInfo, type VersionInfo } from '$lib/services/system.service';

interface SystemState {
    environment: EnvironmentInfo;
    version: VersionInfo;
    initialized: boolean;
}

function createSystemStore() {
    let state = $state<SystemState>({
        environment: systemService.getEnvironmentInfo(),
        version: systemService.getVersionInfo(),
        initialized: true
    });

    const displayVersion = $derived(`v${state.version.version}`);
    const isDevelopment = $derived(state.environment.isDev);

    return {
        get state() { return state; },
        get displayVersion() { return displayVersion; },
        get isDevelopment() { return isDevelopment; }
    };
}

export const systemStore = createSystemStore();
