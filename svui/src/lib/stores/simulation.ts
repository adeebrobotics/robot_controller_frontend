import { get, writable } from 'svelte/store';
import { getServerInstance } from '$lib/api/server-init';
import { logger } from '$lib/logger';

/**
 * Store for managing simulation mode state
 * This ensures the simulation mode state persists across component lifecycles
 */
function createSimulationStore() {
    // Initialize with default value
    const { subscribe, set, update } = writable<boolean>(false);

    return {
        subscribe,
        set,
        update,
        
        /**
         * Initialize the simulation mode state from the server
         */
        initialize: () => {
            try {
                const server = getServerInstance();
                set(server.simulationMode);
                logger.info('Simulation mode initialized:', server.simulationMode);
            } catch (error) {
                logger.warn('Failed to initialize simulation mode:', error);
                set(false);
            }
        },

        /**
         * Toggle simulation mode
         */
        toggle: () => {
            update(current => !current);
        }
    };
}

export const simulationStore = createSimulationStore();
