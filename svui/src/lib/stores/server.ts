import type { Writable } from 'svelte/store';
import { writable, derived } from 'svelte/store';
import { systemService } from '$lib/services/system.service';
import { logger } from '$lib/logger';
import { getServerInstance } from '$lib/api/server-init';
import type { SwVersionResponse } from '$lib/api/types';
import { controller } from './controller';

/**
 * Interface for the server state
 * Includes connection status, server information, and simulation mode
 */
interface ServerState {
    // Connection status
    isConnected: boolean;
    lastChecked: number | null;
    softwareVersion: string | null;
    hasNetworkError: boolean;
    error: string | null;
    connectionInitiated: boolean;
    
    // Connection settings
    serverAddress: string | null;
    serverPort: string | null;
    
    // Simulation mode
    isSimulationModeActive: boolean;
}

/**
 * Interface for the server store
 * Extends the Writable store with methods for managing connection and simulation mode
 */
export interface ServerStore extends Writable<ServerState> {
    // Connection management
    checkConnection: () => Promise<void>;
    isConnectionFresh: () => boolean;
    reset: () => void;
    setConnectionInitiated: (address: string, port: string) => void;
    
    // Simulation mode management
    initializeSimulationMode: () => void;
    toggleSimulationMode: () => void;
    setSimulationMode: (active: boolean) => void;
}

const STALE_THRESHOLD = 5000; // 5 seconds in milliseconds

/**
 * Create the server store
 * This is the central hub for all server-related state, connection management, and simulation mode
 */
function createServerStore(): ServerStore {
    const { subscribe, set, update } = writable<ServerState>({
        // Connection status - initialized as disconnected
        isConnected: false,
        lastChecked: null,
        softwareVersion: null,
        hasNetworkError: false,
        error: null,
        connectionInitiated: false,
        
        // Connection settings - initialized as null
        serverAddress: null,
        serverPort: null,
        
        // Simulation mode - initialized as false
        isSimulationModeActive: false
    });

    return {
        subscribe,
        set,
        update,
        checkConnection: async () => {
            logger.debug('Checking server connection...');
            update((state: ServerState) => ({
                ...state,
                hasNetworkError: false,
                error: null
            }));

            try {
                const response = await systemService.getSoftwareVersion();
                if (response.success) {
                    logger.info('Server connected', { version: response.data });
                    update((state: ServerState) => ({
                        ...state,
                        isConnected: true,
                        lastChecked: Date.now(),
                        softwareVersion: String(response.data),
                        hasNetworkError: false,
                        error: null
                    }));
                }
            } catch (error: any) {
                logger.error('Server connection error', { error });
                update((state: ServerState) => ({
                    ...state,
                    isConnected: false,
                    hasNetworkError: true,
                    error: error.message
                }));
            }
        },
        isConnectionFresh: () => {
            const state = get();
            if (!state.lastChecked) return false;
            return Date.now() - state.lastChecked < STALE_THRESHOLD;
        },
        reset: () => {
            set({
                isConnected: false,
                lastChecked: null,
                softwareVersion: null,
                hasNetworkError: false,
                error: null,
                connectionInitiated: false,
                serverAddress: null,
                serverPort: null,
                isSimulationModeActive: false
            });
        },
        setConnectionInitiated: (address: string, port: string) => {
            update(state => ({
                ...state,
                connectionInitiated: true,
                serverAddress: address,
                serverPort: port
            }));
        },
        
        /**
         * Initialize the simulation mode state from the server
         * This should be called during application startup
         */
        initializeSimulationMode: () => {
            try {
                const server = getServerInstance();
                update(state => ({
                    ...state,
                    isSimulationModeActive: server.simulationMode
                }));
                logger.info('Simulation mode initialized:', server.simulationMode);
            } catch (error) {
                logger.warn('Failed to initialize simulation mode:', error);
                update(state => ({
                    ...state,
                    isSimulationModeActive: false
                }));
            }
        },
        
        /**
         * Toggle simulation mode between active and inactive
         */
        toggleSimulationMode: () => {
            update(state => ({
                ...state,
                isSimulationModeActive: !state.isSimulationModeActive
            }));
            
            // Log the change
            const currentState = get();
            logger.info(`Simulation mode ${currentState.isSimulationModeActive ? 'activated' : 'deactivated'}`);
        },
        
        /**
         * Set simulation mode to a specific state
         * @param active Whether simulation mode should be active
         */
        setSimulationMode: (active: boolean) => {
            update(state => ({
                ...state,
                isSimulationModeActive: active
            }));
            
            // Log the change
            logger.info(`Simulation mode set to ${active ? 'active' : 'inactive'}`);
        }
    };

    // Helper function to get the current state (non-reactive)
    function get() {
        let state: ServerState;
        subscribe(s => (state = s))();
        return state!;
    }
}

// Create and export the store instance
export const serverStore = createServerStore();

// Derived stores for common properties
export const isConnected = derived(serverStore, $store => $store.isConnected);
export const isSimulationModeActive = derived(serverStore, $store => $store.isSimulationModeActive);
export const connectionError = derived(serverStore, $store => $store.error);
