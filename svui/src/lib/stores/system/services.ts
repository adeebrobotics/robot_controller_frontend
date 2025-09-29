// stores/services.ts
import { derived, readable } from 'svelte/store';
import { isSimulationMode } from './simulation.svelte';
import { motionService } from '$lib/services/motion.service';
import { createSimulationService } from '$lib/services/simulation.service';
import { roboVizStore } from '$lib/stores/roboViz/index.svelte';
import type { IMotionService } from '$lib/services/motion.interface';
import type { RobotModel } from '$lib/robo_models/interfaces/robot_model';
import { getUpdateIntervals } from '$lib/config/intervals';

// Get intervals from centralized config (set at init, doesn't change during runtime)
const intervals = getUpdateIntervals();
const SERVICES_INTERVAL = intervals.services;

// Create reactive stores for the dependencies
const simulationModeStore = readable(false, (set) => {
    const interval = setInterval(() => {
        set(isSimulationMode());
    }, SERVICES_INTERVAL);
    return () => clearInterval(interval);
});

const currentRobotModelStore = readable<RobotModel | null>(null, (set) => {
    const interval = setInterval(() => {
        set(roboVizStore.currentModel());
    }, SERVICES_INTERVAL);
    return () => clearInterval(interval);
});

// Create motion service provider that switches between real and simulation services
export const motionServiceProvider = derived(
    [simulationModeStore, currentRobotModelStore],
    ([$isSimulation, $currentModel]): IMotionService => {
        if ($isSimulation && $currentModel) {
            // Service handles its own caching per robot model
            return createSimulationService($currentModel);
        }
        return motionService;
    }
);