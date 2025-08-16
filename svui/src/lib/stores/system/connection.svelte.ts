// stores/connection.svelte.ts
import { logger } from '$lib/utils/logger';
import { getServerInstance, initServer } from '$lib/api/server';
import { isSimulationMode } from './simulation.svelte';
import { get, derived } from 'svelte/store';

// Define the connection store using Svelte 5 runes pattern
export function createConnectionStore() {
  // Private reactive state
  let _isInitDone = $state(false);
  let _isConnected = $state(false);
  let _serverAddress = $state('localhost');
  let _serverPort = $state('5000');
  let _softwareVersion = $state<string | null>(null);
  let _connectionError = $state<string | null>(null);
  let _lastHeartbeatTstamp = $state<number | null>(null);
  
  // Private variable (not reactive)
  let connectionCheckInterval: number | null = null;
  
  // Initialize connection with server address and port
  async function initConnection(address: string, port: string) {
    logger.debug('Initializing connection with', { address, port });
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
      
      logger.info('Server configuration updated:', { address, port });
    } catch (error) {
      logger.error('Failed to configure server:', error);
      throw error;
    }
    
    // Always use the proxy for API calls
    initServer({
      baseUrl: '/api',
      timeout: 5000
    });
  }

  function getServer() {
    return getServerInstance();
  }
  
  // Check connection to server
  async function checkConnection() {
    if (isSimulationMode()) return;
    
    if (!_serverAddress || !_serverPort) {
      _connectionError = 'Server address and port are not set';
      return;
    }
    logger.debug('Checking server connection...');
    _connectionError = null;
    
    try {
      const server = getServer();
      const response = await server.getSoftwareVersion();
      
      if (response.success) {
        logger.info('Server connected', { version: response.data });
        _isConnected = true;
        _softwareVersion = String(response.data);
        _connectionError = null;
        _lastHeartbeatTstamp = Date.now();
      } else {
        logger.error('Server connection failed', { error: response.error });
        _isConnected = false;
        _connectionError = response.error ? 
          String(response.error) : 'Failed to connect to server';
      }
    } catch (error: unknown) {
      logger.error('Server connection error', { error });
      _isConnected = false;
      _connectionError = error instanceof Error ? error.message : "Failed to connect to server";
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
    connectionCheckInterval = setInterval(() => checkConnection(), 10000) as unknown as number;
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
      _softwareVersion = null;
      _connectionError = null;
      _lastHeartbeatTstamp = null;
    } else {
      await startConnectionCheck();
    }
  }
  
  // Setup simulation mode handler
  function handleSimulationModeChange() {
    // Do not run if init is not done
    if (!_isInitDone) return;
    logger.debug("Simulation mode changed to:", isSimulationMode);
    
    if (isSimulationMode()) {
      stopConnectionCheck();
      _isConnected = false;
      _softwareVersion = null;
      _connectionError = null;
      _lastHeartbeatTstamp = null;
    } else {
      startConnectionCheck();
    }
  }
  
  logger.debug("System.Connection store created.");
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
    handleSimulationModeChange,
    destroy() {
      stopConnectionCheck();
    }
  };
}

// Create and export the connection store instance
export const connection = createConnectionStore();

export function connectionStatus() {
  const simMode = isSimulationMode();
  if (simMode) return 'simulation';
  if (connection.connectionError()) return `error: ${connection.connectionError()}`;
  if (!connection.lastHeartbeatTstamp()) return 'disconnected';
  return 'connected';
}