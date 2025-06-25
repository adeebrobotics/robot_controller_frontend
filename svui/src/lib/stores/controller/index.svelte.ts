// Controller store index
import { logger } from '$lib/utils/logger';
import { config } from './config.svelte';
import { validation } from './validation.svelte';
import { server } from './server.svelte';

// Import system store for connection functionality
import { connection as systemConnection, isSimulationMode } from '$lib/stores/system/index.svelte';

// Re-export types
export * from './types';

// Re-export store components
export {
  config,
  validation as ControllerValidation,
  server as ControllerServer,
};

// Convenience derived values
export function hasValidConfiguration() {
  return !config.configurationError();
}

export function hasChanges() {
  return config.hasChanges();
}

// Create controller store with combined API
export const controllerStore = {
  // Config store
  configuration: config.configuration,
  configVersion: config.configVersion,
  configurationError: config.configurationError,
  configurationErrorDetails: config.configurationErrorDetails,
  hasChanges: config.hasChanges,
  loadDefaultConfig: config.loadDefaultConfig,
  loadFromServer: config.loadFromServer,
  writeToServer: config.writeToServer,
  resetConfig: config.resetConfig,
  getRobotModelName: config.getRobotModelName,
  
  // Connection functionality from system store
  isConnected: () => (isSimulationMode || systemConnection.isConnected()),
  connectionError: systemConnection.connectionError,
  
  // Check connection status using system store
  checkConnection: async () => {
    return {
      connected: (isSimulationMode || systemConnection.isConnected()),
      error: systemConnection.connectionError()
    };
  },
  
  // Combined methods
  clearError: () => {
    config.clearError();
    validation.clearErrors();
  },
  
  // Reset all stores
  reset: () => {
    config.reset();
    validation.clearErrors();
    logger.debug('Controller store reset to initial state');
  }
};

logger.debug('Controller store initialized');
