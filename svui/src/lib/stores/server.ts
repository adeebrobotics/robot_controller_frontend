import type { Writable } from 'svelte/store';
import { writable, derived } from 'svelte/store';
import { systemService } from '$lib/services/system.service';
import { getServerInstance } from '$lib/api/server';
import { logger } from '$lib/logger';
import type { SwVersionResponse } from '$lib/api/types';
import { controller } from './controller';

/**
 * Interface for the server state
 * Includes connection status, server information, and simulation mode
 */
interface ServerState {
    // Core operating mode
    isSimulation: boolean;
    isConnected: boolean;
    
    // Server connection details
    serverAddress: string;
    serverPort: string;
    softwareVersion: string | null;
    connectionError: string | null;
    lastHeartbeatTstamp: number | null;
    
    // Server system status
    serverSystemStatus: 'unknown' | 'idle' | 'ready' | 'error';
    serverSystemError: string | null;
    isNetworkInitialized: boolean;
    isAxesInitialized: boolean;
}

/**
 * Interface for the server store
 * Extends the Writable store with methods for managing connection and simulation mode
 */
export interface ServerStore extends Writable<ServerState> {
    // Connection management
    checkConnection: () => Promise<void>;
    setConnectionInitiated: (address: string, port: string) => void;
    updateHeartbeat: () => void;
    
    // Simulation mode management
    setSimulationMode: (active: boolean) => void;
    
    // Server system status management
    setNetworkInitialized: (value: boolean) => void;
    setAxesInitialized: (value: boolean) => void;
    setServerSystemError: (error: string | null) => void;
    
    // Store management
    reset: () => void;
}

/**
 * Create the server store
 * This is the central hub for all server-related state, connection management, and simulation mode
 */
function createServerStore(): ServerStore {
    const { subscribe, set, update } = writable<ServerState>({
        // Core operating mode - default to server mode
        isSimulation: false,
        isConnected: false,
        
        // Connection details - initialized with defaults
        serverAddress: 'localhost',
        serverPort: '5000',
        softwareVersion: null,
        connectionError: null,
        lastHeartbeatTstamp: null,
        
        // Server system status - initialized as unknown
        serverSystemStatus: 'unknown',
        serverSystemError: null,
        isNetworkInitialized: false,
        isAxesInitialized: false
    });

    // Helper function to update serverSystemStatus based on current state
    function updateSystemStatus(state: ServerState): ServerState {
        let status = state.serverSystemStatus;
        
        if (state.serverSystemError) {
            status = 'error';
        } else if (!state.isConnected) {
            status = 'unknown';
        } else if (state.isNetworkInitialized && state.isAxesInitialized) {
            status = 'ready';
        } else if (state.isConnected) {
            status = 'idle';
        }
        
        return { ...state, serverSystemStatus: status };
    }

    return {
        subscribe,
        set,
        update,
        
        checkConnection: async () => {
            logger.debug('Checking server connection...');
            update((state: ServerState) => ({
                ...state,
                connectionError: null
            }));

            try {
                const response = await systemService.getSoftwareVersion();
                if (response.success) {
                    logger.info('Server connected', { version: response.data });
                    update((state: ServerState) => updateSystemStatus({
                        ...state,
                        isConnected: true,
                        softwareVersion: String(response.data),
                        connectionError: null,
                        lastHeartbeatTstamp: Date.now()
                    }));
                } else {
                    // Handle case where API call returns success: false
                    logger.error('Server connection failed', { error: response.error });
                    update((state: ServerState) => updateSystemStatus({
                        ...state,
                        isConnected: false,
                        connectionError: response.error || 'Failed to connect to server'
                    }));
                }
            } catch (error: any) {
                logger.error('Server connection error', { error });
                update((state: ServerState) => updateSystemStatus({
                    ...state,
                    isConnected: false,
                    connectionError: error.message
                }));
            }
        },
        
        setConnectionInitiated: (address: string, port: string) => {
            update(state => ({
                ...state,
                serverAddress: address,
                serverPort: port,
                connectionError: null
            }));
        },
        
        updateHeartbeat: () => {
            update(state => ({
                ...state,
                lastHeartbeatTstamp: Date.now()
            }));
        },
        
        setSimulationMode: (active: boolean) => {
            update(state => {
                // Reset connection-related states when switching to simulation
                if (active && !state.isSimulation) {
                    return updateSystemStatus({ 
                ...state,
                        isSimulation: true,
                        isConnected: false,
                        softwareVersion: null,
                        connectionError: null,
                        lastHeartbeatTstamp: null,
                        isNetworkInitialized: false,
                        isAxesInitialized: false,
                        serverSystemStatus: 'unknown',
                        serverSystemError: null
                    });
                }
                return updateSystemStatus({ ...state, isSimulation: active });
            });
            
            // Log the change
            logger.info(`Simulation mode set to ${active ? 'active' : 'inactive'}`);
        },
        
        setNetworkInitialized: (value: boolean) => {
            update(state => updateSystemStatus({
                ...state,
                isNetworkInitialized: value
            }));
        },
        
        setAxesInitialized: (value: boolean) => {
            update(state => updateSystemStatus({
                ...state,
                isAxesInitialized: value
            }));
        },
        
        setServerSystemError: (error: string | null) => {
            update(state => updateSystemStatus({
                ...state,
                serverSystemError: error
            }));
        },
        
        reset: () => {
            set({
                isSimulation: false,
                isConnected: false,
                serverAddress: 'localhost',
                serverPort: '5000',
                softwareVersion: null,
                connectionError: null,
                lastHeartbeatTstamp: null,
                serverSystemStatus: 'unknown',
                serverSystemError: null,
                isNetworkInitialized: false,
                isAxesInitialized: false
            });
    }
    };
}

// Create and export the store instance
export const serverStore = createServerStore();

// Derived stores for common properties
export const isConnected = derived(serverStore, $store => $store.isConnected);
export const isSimulation = derived(serverStore, $store => $store.isSimulation);
export const connectionError = derived(serverStore, $store => $store.connectionError);
export const isConnectionHealthy = derived(
    [serverStore],
    ([$store]) => {
        return $store.isConnected &&
            $store.lastHeartbeatTstamp !== null &&
            (Date.now() - $store.lastHeartbeatTstamp) < 5000;
    }
);
