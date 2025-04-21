import type { Writable } from 'svelte/store';
import { writable } from 'svelte/store';
import { systemService } from '$lib/services/system.service';
import { logger } from '$lib/logger';

interface ServerState {
    isConnected: boolean;
    lastChecked: number | null;
    softwareVersion: string | null;
    hasNetworkError: boolean;
    error: string | null;
}

export interface ServerStore extends Writable<ServerState> {
    checkConnection: () => Promise<void>;
    isConnectionFresh: () => boolean;
    reset: () => void;
}

const STALE_THRESHOLD = 5000; // 5 seconds in milliseconds

function createServerStore(): ServerStore {
    const { subscribe, set, update } = writable<ServerState>({
        isConnected: false,
        lastChecked: null,
        softwareVersion: null,
        hasNetworkError: false,
        error: null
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
                        softwareVersion: response.data,
                        hasNetworkError: false,
                        error: null
                    }));
                } else {
                    throw new Error('Failed to get software version');
                }
            } catch (error) {
                logger.error('Server connection failed', { error });
                update((state: ServerState) => ({
                    ...state,
                    isConnected: false,
                    lastChecked: Date.now(),
                    hasNetworkError: true,
                    error: error instanceof Error ? error.message : String(error)
                }));
            }
        },
        isConnectionFresh: () => {
            let currentState: ServerState | undefined;
            subscribe((s: ServerState) => { currentState = s; })();
            
            if (!currentState || !currentState.lastChecked || currentState.hasNetworkError) {
                return false;
            }
            
            const age = Date.now() - currentState.lastChecked;
            return age <= STALE_THRESHOLD;
        },
        reset: () => {
            set({
                isConnected: false,
                lastChecked: null,
                softwareVersion: null,
                hasNetworkError: false,
                error: null
            });
        }
    };
}

export const serverStore = createServerStore();
