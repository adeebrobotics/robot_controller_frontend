// stores/services.ts
import { derived } from 'svelte/store';
import { isSimulationMode } from './simulation.svelte';
import { motionService } from '$lib/services/motion.service';
import { simulationService } from '$lib/services/simulation.service';

// export const motionServiceProvider = derived(
//     isSimulationMode,
//     $isSimulation => $isSimulation ? simulationService : motionService
// );