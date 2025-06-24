/**
 * SystemStore (renamed from server.ts)
 * Central hub for managing critical global application state.
 * Implements the Svelte store contract with subscribe, set, and update methods.
 */
import { writable, derived, get, type Writable } from 'svelte/store';
import { logger } from '$lib/utils/logger';
import { getServerInstance } from '$lib/api/server';
import type { IMotionService } from '$lib/services/motion.interface';
import { motionService } from '$lib/services/motion.service';
import { simulationService } from '$lib/services/simulation.service';

/**
 * Interface for the system state
 */
interface SystemState {
    // Core operating mode
    isSimulationMode: boolean;
    isConnected: boolean;
    
    // Server connection details
    serverAddress: string;
    serverPort: string;
    softwareVersion: string | null;
    connectionError: string | null;
    lastHeartbeatTstamp: number | null;
    
    // Server system status
    isNetworkInitialized: boolean;
    isAxesInitialized: boolean;
    serverSystemError: string | null;
    
    // 3D Simulation status
    is3DSimRunning: boolean;
}

/**
 * Interface for the system store
 * Extends the Writable store with methods for managing system state and services
 */
export interface SystemStore extends Writable<SystemState> {
    // Connection management
    checkConnection: () => Promise<void>;
    setConnectionDetails: (address: string, port: string) => void;
    updateHeartbeat: () => void;
    toggleConnection: () => Promise<void>;
    
    // Simulation mode management
    setSimulationMode: (active: boolean) => void;
    
    // Server system status management
    setNetworkInitialized: (value: boolean) => void;
    setAxesInitialized: (value: boolean) => void;
    setServerSystemError: (error: string | null) => void;
    
    // 3D Simulation status management
    set3DSimRunning: (isRunning: boolean) => void;
    
    // Service provisioning
    getMotionService: () => IMotionService;
    
    // Store management
    reset: () => void;
}

// Create the system store
export const systemStore = createSystemStore();

// Create derived values using Svelte derived stores
export const isSimulationRunning = derived(systemStore, $store => $store.is3DSimRunning);
export const isConnected = derived(systemStore, $store => $store.isConnected);
export const hasValidConnection = derived(systemStore, $store => $store.isConnected && !$store.connectionError);
export const isNetworkReady = derived(systemStore, $store => $store.isNetworkInitialized && $store.isAxesInitialized);
export const isSimulationMode = derived(systemStore, $store => $store.isSimulationMode);

/**
 * Create the system store
 * This is the central hub for system state and service provisioning
 */
function createSystemStore(): SystemStore {
    const { subscribe, set, update } = writable<SystemState>({
        // Core operating mode
        isSimulationMode: false,
        isConnected: false,
        
        // Connection details
        serverAddress: 'localhost',
        serverPort: '5000',
        softwareVersion: null,
        connectionError: null,
        lastHeartbeatTstamp: null,
        
        // Server system status
        isNetworkInitialized: false,
        isAxesInitialized: false,
        serverSystemError: null,
        
        // 3D Simulation status
        is3DSimRunning: false
    });
    
    // Derived store for connection status
    const connectionStatus = derived(
        { subscribe },
        ($state) => {
            if ($state.isSimulationMode) return 'simulation';
            if ($state.connectionError) return `error: ${$state.connectionError}`;
            if (!$state.lastHeartbeatTstamp) return 'disconnected';
            return 'connected';
        }
    );
    
    // Setup connection check interval
    let connectionCheckInterval: number | null = null;
    
    async function startConnectionCheck() {
        const state = get({ subscribe });
        if (state.isSimulationMode || connectionCheckInterval) return;
        
        // Define checkConnection function
        const checkConnection = async () => {
            const state = get({ subscribe });
            if (state.isSimulationMode) return;
            
            logger.debug('Checking server connection...');
            update(state => ({ ...state, connectionError: null }));
            
            try {
                const server = getServerInstance();
                const response = await server.getSoftwareVersion();
                
                if (response.success) {
                    logger.info('Server connected', { version: response.data });
                    update(state => ({
                        ...state,
                        isConnected: true,
                        softwareVersion: String(response.data),
                        connectionError: null,
                        lastHeartbeatTstamp: Date.now()
                    }));
                } else {
                    logger.error('Server connection failed', { error: response.error });
                    update(state => ({
                        ...state,
                        isConnected: false,
                        connectionError: response.error ? String(response.error) : 'Failed to connect to server'
                    }));
                }
            } catch (error: any) {
                logger.error('Server connection error', { error });
                update(state => ({
                    ...state,
                    isConnected: false,
                    connectionError: error.message
                }));
            }
        };
        
        // Check connection immediately
        await checkConnection();
        
        // Setup interval for periodic checks
        connectionCheckInterval = setInterval(() => {
            checkConnection();
        }, 10000); // Every 10 seconds
    }
    
    function stopConnectionCheck() {
        if (connectionCheckInterval) {
            clearInterval(connectionCheckInterval);
            connectionCheckInterval = null;
        }
    }
    
    // Start connection check when store is created
    startConnectionCheck();
    
    return {
        subscribe,
        set,
        update,
        
        // Connection management
        
        checkConnection: async () => {
            const state = get({ subscribe });
            if (state.isSimulationMode) return;
            
            logger.debug('Checking server connection...');
            update(state => ({ ...state, connectionError: null }));
            
            try {
                const server = getServerInstance();
                const response = await server.getSoftwareVersion();
                
                if (response.success) {
                    logger.info('Server connected', { version: response.data });
                    update(state => ({
                        ...state,
                        isConnected: true,
                        softwareVersion: String(response.data),
                        connectionError: null,
                        lastHeartbeatTstamp: Date.now()
                    }));
                } else {
                    logger.error('Server connection failed', { error: response.error });
                    update(state => ({
                        ...state,
                        isConnected: false,
                        connectionError: response.error ? String(response.error) : 'Failed to connect to server'
                    }));
                }
            } catch (error: any) {
                logger.error('Server connection error', { error });
                update(state => ({
                    ...state,
                    isConnected: false,
                    connectionError: error.message
                }));
            }
        },
        
        setConnectionDetails: (address: string, port: string) => {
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
        
        // Simulation mode management
        setSimulationMode: (active: boolean) => {
            update(state => {
                // Reset connection-related states when switching to simulation
                if (active && !state.isSimulationMode) {
                    if (active) {
                        stopConnectionCheck();
                    } else {
                        startConnectionCheck();
                    }
                    
                    return {
                        ...state,
                        isSimulationMode: active,
                        isConnected: false,
                        softwareVersion: null,
                        connectionError: null,
                        lastHeartbeatTstamp: null,
                        isNetworkInitialized: false,
                        isAxesInitialized: false,
                        serverSystemError: null
                    };
                }
                return { ...state, isSimulationMode: active };
            });
            
            logger.info(`Simulation mode set to ${active ? 'active' : 'inactive'}`);
        },
        
        // Server system status management
        setNetworkInitialized: (value: boolean) => {
            update(state => ({
                ...state,
                isNetworkInitialized: value
            }));
        },
        
        setAxesInitialized: (value: boolean) => {
            update(state => ({
                ...state,
                isAxesInitialized: value
            }));
        },
        
        setServerSystemError: (error: string | null) => {
            update(state => ({
                ...state,
                serverSystemError: error
            }));
        },
        
        // Service provisioning
        getMotionService: () => {
            const state = get({ subscribe });
            return state.isSimulationMode ? simulationService : motionService;
        },
        
        // Store management
        reset: () => {
            set({
                isSimulationMode: false,
                isConnected: false,
                serverAddress: 'localhost',
                serverPort: '5000',
                softwareVersion: null,
                connectionError: null,
                lastHeartbeatTstamp: null,
                isNetworkInitialized: false,
                isAxesInitialized: false,
                serverSystemError: null,
                is3DSimRunning: false
            });
            startConnectionCheck();
        }
    };
}

// Singleton instance already exported above
