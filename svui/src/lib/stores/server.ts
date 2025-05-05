import type { Writable } from 'svelte/store';
import { writable } from 'svelte/store';
import { systemService } from '$lib/services/system.service';
import { logger } from '$lib/logger';
import { getServerInstance } from '$lib/api/server-init';
import type { SwVersionResponse } from '$lib/api/types';

interface ServerState {
    isConnected: boolean;
    lastChecked: number | null;
    softwareVersion: string | null;
    hasNetworkError: boolean;
    error: string | null;
    simulationMode: boolean;
    connectionInitiated: boolean;
    serverAddress: string | null;
    serverPort: string | null;
}

export interface ServerStore extends Writable<ServerState> {
    checkConnection: () => Promise<void>;
    isConnectionFresh: () => boolean;
    reset: () => void;
    initSimulationMode: () => void;
    setConnectionInitiated: (address: string, port: string) => void;
}

const STALE_THRESHOLD = 5000; // 5 seconds in milliseconds

function createServerStore(): ServerStore {
    const { subscribe, set, update } = writable<ServerState>({
        isConnected: false,
        lastChecked: null,
        softwareVersion: null,
        hasNetworkError: false,
        error: null,
        simulationMode: false,
        connectionInitiated: false,
        serverAddress: null,
        serverPort: null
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
                simulationMode: false,
                connectionInitiated: false,
                serverAddress: null,
                serverPort: null
            });
        },
        initSimulationMode: () => {
            // check if simulation mode is already set
            if (get().simulationMode) return;
            try {
                const server = getServerInstance();
                update(state => ({
                    ...state,
                    simulationMode: server.simulationMode
                }));
                logger.info('Simulation mode initialized:', server.simulationMode);
            } catch (error) {
                logger.warn('Failed to initialize simulation mode:', error);
            }
        },
        setConnectionInitiated: (address: string, port: string) => {
            update(state => ({
                ...state,
                connectionInitiated: true,
                serverAddress: address,
                serverPort: port
            }));
        }
    };

    function get() {
        let state: ServerState;
        subscribe(s => (state = s))();
        return state!;
    }
}

export const serverStore = createServerStore();
