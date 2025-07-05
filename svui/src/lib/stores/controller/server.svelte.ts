// stores/controller/server.ts

interface ServerState {
    isNetworkInitialized: boolean;
    isAxesInitialized: boolean;
    serverError: string | null;
}

function createServerStore() {
    let _serverError = $state<string | null>(null);
    let _isNetworkInitialized = $state(false);
    let _isAxesInitialized = $state(false);

    return {
        serverError: () => _serverError,
        isNetworkInitialized: () => _isNetworkInitialized,
        isAxesInitialized: () => _isAxesInitialized,
        setNetworkInitialized: (value: boolean) => {
            _isNetworkInitialized = value;
        },
        setAxesInitialized: (value: boolean) => {
            _isAxesInitialized = value;
        },
        setServerSystemError: (error: string | null) => {
            _serverError = error;
        },
        reset: () => {
            _isNetworkInitialized = false;
            _isAxesInitialized = false;
            _serverError = null;
        }
    };
}

export const server = createServerStore();
