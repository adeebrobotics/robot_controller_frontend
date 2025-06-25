// Controller configuration store
import { logger } from '$lib/utils/logger';
import { loadConfiguration, writeConfiguration } from '$lib/api/config';
import defaultConfig from '$lib/data/default_config.json';
import type { Controller, ErrorDetails, RobotModelType } from './types';
import { validation } from './validation.svelte';
import { deepClone, isEqual, createErrorDetails } from './utils.svelte';
import { robotLoader } from '$lib/services/robot_loader';

// Create configuration store
export function createConfigStore() {
  // Private reactive state
  let _configuration = $state<Controller | null>(null);
  let _originalConfiguration = $state<Controller | null>(null);
  let _configVersion = $state<string | null>(null);
  let _configurationError = $state<string | null>(null);
  let _configurationErrorDetails = $state<ErrorDetails | null>(null);
  
  // Computed state
  const _hasChanges = $derived(_configuration && _originalConfiguration ? 
    !isEqual(_configuration, _originalConfiguration) : false);
  
  // Load the default configuration for simulation mode
  async function loadDefaultConfig() {
    try {
      const isValid = validation.validateConfiguration(defaultConfig);
      
      if (!isValid) {
        const error = validation.validationError() || 'Invalid default configuration';
        logger.error(error);
        _configurationError = error;
        _configurationErrorDetails = validation.validationErrorDetails();
        throw new Error(error);
      }
      
      _configuration = defaultConfig as Controller;
      _originalConfiguration = deepClone(defaultConfig) as Controller;
      _configVersion = 'default';
      _configurationError = null;
      _configurationErrorDetails = null;
      
      logger.debug('Default configuration loaded');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Failed to load default configuration:', errorMessage);
      
      _configurationError = errorMessage;
      _configurationErrorDetails = validation.validationErrorDetails() || 
        createErrorDetails(error, 'validation');
      
      throw error;
    }
  }

  // Load configuration from server
  async function loadFromServer() {
    try {
      const config = await loadConfiguration();
      const isValid = validation.validateConfiguration(config);
      
      if (!isValid) {
        const error = validation.validationError() || 'Invalid configuration from server';
        logger.error(error);
        _configurationError = error;
        _configurationErrorDetails = validation.validationErrorDetails();
        throw new Error(error);
      }
      
      // Extract version if it exists or use timestamp
      const version = 'version' in config ? String(config.version) : new Date().toISOString();
      
      _configuration = config as Controller;
      _originalConfiguration = deepClone(config) as Controller;
      _configVersion = version;
      _configurationError = null;
      _configurationErrorDetails = null;
      
      logger.debug('Configuration loaded from server');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Failed to load configuration from server:', errorMessage);
      
      _configurationError = errorMessage;
      _configurationErrorDetails = validation.validationErrorDetails() || 
        createErrorDetails(error);
      
      throw error;
    }
  }

  // Write current configuration to server
  async function writeToServer() {
    if (!_configuration) {
      const error = 'No configuration to write to server';
      logger.error(error);
      
      _configurationError = error;
      _configurationErrorDetails = {
        type: 'unknown',
        message: error
      };
      
      throw new Error(error);
    }

    try {
      await writeConfiguration(_configuration);
      
      // Update original configuration to match current after successful save
      _originalConfiguration = deepClone(_configuration);
      _configurationError = null;
      _configurationErrorDetails = null;
      
      logger.debug('Configuration written to server');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Failed to write configuration to server:', errorMessage);
      
      _configurationError = errorMessage;
      _configurationErrorDetails = createErrorDetails(error);
      
      throw error;
    }
  }

  // Reset configuration to original server state
  function resetConfig() {
    if (_originalConfiguration) {
      _configuration = deepClone(_originalConfiguration);
      _configurationError = null;
      _configurationErrorDetails = null;
      
      logger.debug('Configuration reset to server state');
    }
  }

  // Get robot model name from configuration
  function getRobotModelName(): RobotModelType {
    const defaultModel: RobotModelType = 'ARC1000';
    
    if (!_configuration?.model) {
      return defaultModel;
    }
    
    return robotLoader.isModelSupported(_configuration.model) ? 
      _configuration.model as RobotModelType : defaultModel;
  }

  // Clear configuration error
  function clearError() {
    _configurationError = null;
    _configurationErrorDetails = null;
  }

  // Reset store to initial state
  function reset() {
    _configuration = null;
    _originalConfiguration = null;
    _configVersion = null;
    _configurationError = null;
    _configurationErrorDetails = null;
    
    logger.debug('Controller config store reset to initial state');
  }

  // Return public API
  return {
    // Readonly state exports
    configuration: () => _configuration,
    originalConfiguration: () => _originalConfiguration,
    configVersion: () => _configVersion,
    configurationError: () => _configurationError,
    configurationErrorDetails: () => _configurationErrorDetails,
    hasChanges: () => _hasChanges,
    
    // Methods
    loadDefaultConfig,
    loadFromServer,
    writeToServer,
    resetConfig,
    getRobotModelName,
    clearError,
    reset
  };
}

// Create and export config store instance
export const config = createConfigStore();

logger.debug('Controller config store created');
