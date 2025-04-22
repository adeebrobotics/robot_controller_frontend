/**
 * Server initialization module
 * This file is responsible for initializing the server API with the correct configuration
 */

import { initializeServer, getServer } from './server';
import { logger } from '../logger';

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
 */
export function getServerInstance() {
  return getServer();
}
