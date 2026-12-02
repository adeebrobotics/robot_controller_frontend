// stores/connection.svelte.ts
import { DEBUG } from '$lib/config/debug';
import { logger } from '$lib/utils/logger';
import { getServerInstance, initServer } from '$lib/services/api-runtime';
import { get, derived } from 'svelte/store';
import { startStatusTracking } from './runtime.svelte';
import { uiConfig } from './ui-config.svelte';

// Define the connection store using Svelte 5 runes pattern
export function createConnectionStore() {
  // Private reactive state
  let _isInitDone = $state(false);
  let _isConnected = $state(false);
  let _serverAddress = $state(uiConfig.server.defaultAddress);
  let _serverPort = $state(uiConfig.server.defaultPort);
  let _softwareVersion = $state("");
  let _connectionError = $state<string | null>(null);
  let _lastHeartbeatTstamp = $state<number | null>(null);
  
  // Private variable (not reactive)
  let connectionCheckInterval: number | null = null;
  let connectionCheckPromise: Promise<void> | null = null;
  
  // Initialize connection with server address and port
  async function initConnection(address: string, port: string) {
    if (DEBUG) console.log('Initializing connection with', { address, port });
    _serverAddress = address;
    _serverPort = port;
    
    try {
      // Send server configuration to the SvelteKit backend
      const response = await fetch('/api/config/server', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ address, port })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to configure server');
      }
      
      logger.info('Server connected', { address, port });
    } catch (error) {
      console.error('Failed to configure server:', error);
      throw error;
    }
    
    // Always use the proxy for API calls
    initServer({
      baseUrl: '/api',
      timeout: uiConfig.commandTimeouts.defaultTimeoutMs
    });
  }

  function getServer() {
    return getServerInstance();
  }
  
  // Check connection to server
  async function checkConnection() {
    if (connectionCheckPromise) return connectionCheckPromise;
    if (!_serverAddress || !_serverPort) {
      _connectionError = 'Server address and port are not set';
      return;
    }
    const checkPromise = (async () => {
      if (DEBUG) console.log('Checking server connection...');
      _connectionError = null;

      try {
        const server = getServer();
        const response = await server.system.getSoftwareVersion();

        if (response.success) {
          logger.info('Server connected', { version: response.data });
          _isConnected = true;
          _softwareVersion = typeof response.data === 'object' && response.data !== null && 'version' in response.data
            ? String((response.data as any).version)
            : String(response.data || '');
          _connectionError = null;
          _lastHeartbeatTstamp = Date.now();
          // Start status tracking automatically when connected
          startStatusTracking();
        } else {
          logger.error('Server connection failed', { error: response.error });
          _isConnected = false;
          _connectionError = response.error
            ? String(response.error)
            : 'Failed to connect to server';
        }
      } catch (error: unknown) {
        console.error('Server connection error', { error });
        _isConnected = false;
        _connectionError = error instanceof Error ? error.message : 'Failed to connect to server';
      }
    })();

    connectionCheckPromise = checkPromise;
    try {
      await checkPromise;
    } finally {
      connectionCheckPromise = null;
    }
  }
  
  // Start periodic connection check
  async function startConnectionCheck() {
    if (!_serverAddress || !_serverPort) {
      _connectionError = 'Server address and port are not set. Connection check not started.';
      return;
    }
    if (connectionCheckInterval) return;
    
    await checkConnection();
    connectionCheckInterval = setInterval(
      () => checkConnection(),
      uiConfig.server.connectionCheckIntervalMs
    ) as unknown as number;
  }
  
  // Stop periodic connection check
  function stopConnectionCheck() {
    if (connectionCheckInterval) {
      clearInterval(connectionCheckInterval);
      connectionCheckInterval = null;
    }
  }
  
  // Update heartbeat timestamp
  function updateHeartbeat() {
    _lastHeartbeatTstamp = Date.now();
  }

  function resetError() {
    _connectionError = null;
  }
  
  // Toggle connection state
  async function toggleConnection() {
    if (_isConnected) {
      stopConnectionCheck();
      _isConnected = false;
      _softwareVersion = "";
      _connectionError = null;
      _lastHeartbeatTstamp = null;
    } else {
      await startConnectionCheck();
    }
  }
  
  _isInitDone = true;
  
  // Return the public API with readonly state exports
  return {
    // Readonly state exports
    isConnected: () => _isConnected,
    serverAddress: () => _serverAddress,
    serverPort: () => _serverPort,
    softwareVersion: () => _softwareVersion,
    connectionError: () => _connectionError,
    lastHeartbeatTstamp: () => _lastHeartbeatTstamp,

    // Methods
    initConnection,
    getServer,
    checkConnection,
    startConnectionCheck,
    stopConnectionCheck,
    updateHeartbeat,
    toggleConnection,
    resetError,
    destroy() {
      stopConnectionCheck();
    }
  };
}

// Create and export the connection store instance
export const connection = createConnectionStore();

export function connectionStatus() {
  if (connection.connectionError()) return `error: ${connection.connectionError()}`;
  if (!connection.lastHeartbeatTstamp()) return 'disconnected';
  return 'connected';
}
