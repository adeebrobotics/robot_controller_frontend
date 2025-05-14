/**
 * Server initialization module
 * This file is responsible for initializing the server API with the correct configuration
 */

import { initializeServer, getServer } from './server';
import { logger } from '../logger';
import { get } from 'svelte/store';
import { isSimulationModeActive } from '../stores/server';

// Default server configuration
const DEFAULT_CONFIG = {
  baseUrl: 'http://localhost:5000',
  timeout: 5000,
  simulationMode: false
};

/**
 * Initialize the server with custom configuration
 * This should be called once at application startup
 */
export function initServer(config = DEFAULT_CONFIG) {
  logger.info('Initializing server with config:', config);
  return initializeServer(config);
}

/**
 * Get the server instance
 * This will throw an error if the server has not been initialized
 * 
 * This function now acts as a factory method that returns either a live or simulated server
 * based on the isSimulationModeActive store's value
 */
export function getServerInstance() {
  // Check if simulation mode is active from the store
  const simulationActive = get(isSimulationModeActive);
  
  // Get the server instance
  const server = getServer();
  
  // Update the server's simulation mode to match the current store value
  if (server.simulationMode !== simulationActive) {
    logger.info(`Updating server simulation mode to: ${simulationActive}`);
    server.simulationMode = simulationActive;
  }
  
  return server;
}
