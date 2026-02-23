// Controller configuration store
import { DEBUG } from '$lib/config/debug';
import { logger } from '$lib/utils/logger';
import { loadConfiguration, writeConfiguration, listConfigurationFiles } from '$lib/api/config';
import defaultConfig from '$lib/config/default_config.json';
import type { Controller, ErrorDetails, RobotModelType } from './types';
import { validation } from './validation.svelte';
import { deepClone, isEqual, createErrorDetails } from './utils.svelte';
import { robotLoader } from '$lib/services/robot_loader';
import { nanoid } from 'nanoid';

/**
 * Injects UI-only hash IDs into config arrays that need them.
 * Called once when config is loaded from server or default.
 */
function injectUIIds(config: Controller): void {
  // Parts don't have backend IDs - inject hash IDs
  config.parts?.forEach((part: any) => {
    if (!part.id) {
      part.id = nanoid(6);
    }
  });
  

   // FIX: ethernet is a single object, not an array
  if (config.ethernet && !(config.ethernet as any).id) {
    (config.ethernet as any).id = nanoid(6);
  }

  // FIX: ethercat is also a single object, not an array
  if (config.ethercat && !(config.ethercat as any).id) {
    (config.ethercat as any).id = nanoid(6);
  }

  // Containers don't have backend IDs - inject hash IDs
  config.containers?.forEach((container: any) => {
    if (!container.id) {
      container.id = nanoid(6);
    }
  });
  
  // Conveyors don't have backend IDs - inject hash IDs
  config.conveyors?.forEach((conveyor: any) => {
    if (!conveyor.id) {
      conveyor.id = nanoid(6);
    }
  });
  
  // Cycles don't have backend IDs - inject hash IDs
  config.cycles?.forEach((cycle: any) => {
    if (!cycle.id) {
      cycle.id = nanoid(6);
    }
  });
  
  // Axes use numeric IDs (array index) - inject them
  config.axes?.forEach((axis: any, idx: number) => {
    axis.id = idx;
    axis.name = `Axis ${idx}`;
  });
  
  // Groups use numeric IDs (array index) - inject them
  config.groups?.forEach((group: any, idx: number) => {
    group.id = idx;
    group.name = `Group ${idx}`;
  });
}

/**
 * Strips UI-only IDs from config before saving to backend.
 * Returns a clean copy without modifying the original.
 */
function stripUIIds(config: Controller): Controller {
  const cleaned = deepClone(config);
  
  // Remove UI-only hash IDs before sending to backend
  cleaned.parts?.forEach((part: any) => delete part.id);
  cleaned.containers?.forEach((container: any) => delete container.id);
  cleaned.conveyors?.forEach((conveyor: any) => delete conveyor.id);
  cleaned.cycles?.forEach((cycle: any) => delete cycle.id);
  
  // FIX: ethernet is a single object, not an array
  if (cleaned.ethernet) {
    delete (cleaned.ethernet as any).id;
  }
  if (cleaned.ethercat) {
    delete (cleaned.ethercat as any).id;
  }

  // Remove UI-only numeric IDs before sending to backend
  cleaned.axes?.forEach((axis: any) => {
    delete axis.id;
    delete axis.name;
  });
  cleaned.groups?.forEach((group: any) => {
    delete group.id;
    delete group.name;
  });
  
  return cleaned;
}

// Create configuration store
export function createConfigStore() {
  // Private reactive state
  let _configuration = $state<Controller | null>(null);
  let _originalConfiguration = $state<Controller | null>(null);
  let _configVersion = $state<string | null>(null);
  let _configurationError = $state<string | null>(null);
  let _configurationErrorDetails = $state<ErrorDetails | null>(null);
  let _availableConfigFiles = $state<string[]>([]);
  let _currentConfigFile = $state<string | null>(null);
  
  // Computed state
  const _hasChanges = $derived(_configuration && _originalConfiguration ? 
    !isEqual(_configuration, _originalConfiguration) : false);
  
  // Load the default configuration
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
      
      // Clone default config and inject UI-only IDs
      const config = deepClone(defaultConfig) as unknown as Controller;
      injectUIIds(config);
      
      _configuration = config;
      _originalConfiguration = deepClone(config);
      _configVersion = 'default';
      _configurationError = null;
      _configurationErrorDetails = null;
      
      if (DEBUG) console.log('Default configuration loaded');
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
      
      // Inject UI-only IDs
      injectUIIds(config);
      
      _configuration = config as Controller;
      _originalConfiguration = deepClone(config) as Controller;
      _configVersion = version;
      _configurationError = null;
      _configurationErrorDetails = null;
      
      if (DEBUG) console.log('Configuration loaded from server');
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
  async function writeToServer(fileName: string = '') {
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
      // Strip UI-only IDs before sending to backend
      const configToSave = stripUIIds(_configuration);
      await writeConfiguration(configToSave, fileName);
      
      // If a filename was provided, update the current config file
      if (fileName) {
        _currentConfigFile = fileName;
      }
      
      // Update original configuration to match current after successful save
      _originalConfiguration = deepClone(_configuration);
      _configurationError = null;
      _configurationErrorDetails = null;
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Failed to write configuration to server:', errorMessage);
      
      _configurationError = errorMessage;
      _configurationErrorDetails = createErrorDetails(error);
      
      throw error;
    }
  }

  // List available configuration files
  async function listConfigFiles() {
    try {
      const files = await listConfigurationFiles();
      _availableConfigFiles = files;
      
      if (DEBUG) console.log(`Found ${files.length} config files`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Failed to list configuration files:', errorMessage);
      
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
      
      if (DEBUG) console.log('Configuration reset to server state');
    }
  }

  // Get robot model name from configuration
  function getRobotModelName(): RobotModelType | null {
    if (!_configuration) {
      return null;
    }

    // Prefer model_name from the first group, as per new standard
    let modelName = _configuration.groups?.[0]?.model_name;

    // Fallback to deprecated top-level model for backward compatibility
    if (!modelName) {
      modelName = _configuration.model;
    }

    if (!modelName) {
      console.warn('Robot model not found in configuration');
      return null;
    }

    if (!robotLoader.isModelSupported(modelName)) {
      console.warn(`Unsupported robot model '${modelName}' in configuration`);
      return null;
    }

    return modelName;
  }

  // Set robot model name in configuration
  function setRobotModelName(modelName: RobotModelType): boolean {
    if (!_configuration) {
      logger.error('Cannot set robot model: No configuration loaded');
      return false;
    }

    if (!robotLoader.isModelSupported(modelName)) {
      logger.error(`Cannot set unsupported robot model: ${modelName}`);
      return false;
    }

    try {
      // Ensure we have at least one group
      if (!_configuration.groups || _configuration.groups.length === 0) {
        logger.error('Cannot set robot model: No groups in configuration');
        return false;
      }

      // Update the first group's model_name
      const updatedGroups = [..._configuration.groups];
      updatedGroups[0] = {
        ...updatedGroups[0],
        model_name: modelName
      };

      // Update the configuration
      const success = updateConfiguration({ groups: updatedGroups });
      if (success) {
        if (DEBUG) console.log(`Robot model set to: ${modelName}`);
      }

      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Failed to set robot model:', errorMessage);
      return false;
    }
  }

  // Clear configuration error
  function clearError() {
    _configurationError = null;
    _configurationErrorDetails = null;
  }

  // Update configuration without saving to server
  function updateConfiguration(newConfig: Partial<Controller>) {
    if (!_configuration) {
      logger.error('Cannot update configuration: No configuration loaded');
      return false;
    }
    
    try {
      // Create a new configuration by merging current with updates
      const updatedConfig = {
        ..._configuration,
        ...newConfig
      };
      
      // Validate the updated configuration
      const isValid = validation.validateConfiguration(updatedConfig);
      
      if (!isValid) {
        const error = validation.validationError() || 'Invalid configuration update';
        logger.error(error);
        _configurationError = error;
        _configurationErrorDetails = validation.validationErrorDetails();
        return false;
      }
      
      // Update the configuration
      _configuration = updatedConfig as Controller;
      _configurationError = null;
      _configurationErrorDetails = null;
      
      if (DEBUG) console.log('Configuration updated');
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Failed to update configuration:', errorMessage);
      
      _configurationError = errorMessage;
      _configurationErrorDetails = createErrorDetails(error);
      
      return false;
    }
  }

  // Add a component to a configuration array (e.g., cameras, axes)
  function addComponent(type: string, component: any) {
    if (!_configuration) {
      logger.error(`Cannot add ${type}: No configuration loaded`);
      return false;
    }
    
    try {
      // Check if the type exists in the configuration
      if (!(type in _configuration)) {
        logger.error(`Cannot add ${type}: Type does not exist in configuration`);
        return false;
      }
      
      // Get the current array of components
      const configValue = _configuration[type as keyof Controller];
      if (!Array.isArray(configValue)) {
        logger.error(`Cannot add to ${type}: Not an array type`);
        return false;
      }
      
      const components = [...configValue];
      
      // Add the new component
      components.push(component);
      
      // Create an update object
      const update = {} as Partial<Controller>;
      (update as any)[type] = components;
      
      // Update the configuration
      const success = updateConfiguration(update);
      if (success) {
        if (DEBUG) console.log(`Added ${type} component`);
      }
      
      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to add ${type} component:`, errorMessage);
      return false;
    }
  }
  
  // Update a component in a configuration array by index
  function updateComponent(type: string, index: number, updates: any) {
    if (!_configuration) {
      logger.error(`Cannot update ${type}: No configuration loaded`);
      return false;
    }
    
    try {
      // Check if the type exists in the configuration
      if (!(type in _configuration)) {
        logger.error(`Cannot update ${type}: Type does not exist in configuration`);
        return false;
      }
      
      // Get the current array of components
      const configValue = _configuration[type as keyof Controller];
      if (!Array.isArray(configValue)) {
        logger.error(`Cannot update ${type}: Not an array type`);
        return false;
      }
      
      const components = [...configValue];
      
      // Check if index is valid
      if (index < 0 || index >= components.length) {
        logger.error(`Cannot update ${type}: Index ${index} out of range`);
        return false;
      }
      
      // Update the component at the specified index
      components[index] = { ...components[index], ...updates };
      
      // Create an update object
      const update = {} as Partial<Controller>;
      (update as any)[type] = components;
      
      // Update the configuration
      const success = updateConfiguration(update);
      if (success) {
        if (DEBUG) console.log(`Updated ${type} component at index ${index}`);
      }
      
      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to update ${type} component:`, errorMessage);
      return false;
    }
  }
  
  // Remove the last component from a configuration array
  function removeLastComponent(type: string) {
    if (!_configuration) {
      logger.error(`Cannot remove ${type}: No configuration loaded`);
      return false;
    }
    
    try {
      // Check if the type exists in the configuration
      if (!(type in _configuration)) {
        logger.error(`Cannot remove ${type}: Type does not exist in configuration`);
        return false;
      }
      
      // Get the current array of components
      const configValue = _configuration[type as keyof Controller];
      if (!Array.isArray(configValue)) {
        logger.error(`Cannot remove ${type}: Not an array type`);
        return false;
      }
      
      const components = [...configValue];
      
      // Check if there are any components to remove
      if (components.length === 0) {
        logger.error(`Cannot remove ${type}: No components to remove`);
        return false;
      }
      
      // Remove the last component
      components.pop();
      
      // Create an update object
      const update = {} as Partial<Controller>;
      (update as any)[type] = components;
      
      // Update the configuration
      const success = updateConfiguration(update);
      if (success) {
        if (DEBUG) console.log(`Removed last ${type} component`);
      }
      
      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to remove ${type} component:`, errorMessage);
      return false;
    }
  }

  // Reset store to initial state
  function reset() {
    _configuration = null;
    _originalConfiguration = null;
    _configVersion = null;
    _configurationError = null;
    _configurationErrorDetails = null;
    
    if (DEBUG) console.log('Controller config store reset to initial state');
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
    availableConfigFiles: () => _availableConfigFiles,
    currentConfigFile: () => _currentConfigFile,
    
    // Methods
    loadDefaultConfig,
    loadFromServer,
    writeToServer,
    listConfigFiles,
    resetConfig,
    updateConfiguration,
    getRobotModelName,
    setRobotModelName,
    clearError,
    reset,
    
    // Component manipulation methods
    addComponent,
    updateComponent,
    removeLastComponent
  };
}

// Create and export config store instance
export const config = createConfigStore();
