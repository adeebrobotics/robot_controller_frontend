// Robot configuration store
import { DEBUG } from '$lib/config/debug';
import { logger } from '$lib/utils/logger';
import { loadConfiguration, writeConfiguration, listConfigurationFiles } from '$lib/services/configuration.service';
import defaultConfig from '$lib/config/default_config.json';
import type { Config, ErrorDetails, RobotModelType } from './types';
import { validation } from './validation.svelte';
import { deepClone, isEqual, createErrorDetails } from './utils.svelte';
import { nanoid } from 'nanoid';
import { axis } from './axis.svelte';
import { toSchemaKey, type ConfigCollectionKey } from '$lib/adapters/entity-naming.adapter';

const CONFIG_COLLECTION_KEYS: readonly ConfigCollectionKey[] = [
  'axes',
  'groups',
  'cameras',
  'conveyors',
  'containers',
  'parts',
  'cycles'
];

/** Treat omitted optional collection sections as empty in configs from the API. */
function normalizeLoadedConfig(config: Config): Config {
  const normalized = { ...config };
  for (const key of CONFIG_COLLECTION_KEYS) {
    if (normalized[key] == null) {
      (normalized as Record<ConfigCollectionKey, unknown>)[key] = [];
    }
  }
  return normalized;
}

/**
 * Injects UI-only hash IDs into config arrays that need them.
/**
 * Injects UI-only unique identifier (_uid) into config collections.
 * Called once when config is loaded from server or default.
 */
export function injectUIUids(config: Config): void {
  const sections = ['axes', 'groups', 'containers', 'conveyors', 'cycles', 'parts', 'cameras'] as const;
  for (const s of sections) {
    const list = config[s];
    if (Array.isArray(list)) {
      list.forEach((item: any) => {
        if (!item._uid) item._uid = nanoid(8);
      });
    }
  }

  if (config.ethernet && !(config.ethernet as any)._uid) {
    (config.ethernet as any)._uid = nanoid(8);
  }
  if (config.ethercat && !(config.ethercat as any)._uid) {
    (config.ethercat as any)._uid = nanoid(8);
  }
}

/**
 * Strips UI-only _uid identifiers from config before sending to backend.
 * Returns a clean copy without modifying the original.
 */
export function stripUIUids(config: Config): Config {
  const cleaned = deepClone(config);
  const sections = ['axes', 'groups', 'containers', 'conveyors', 'cycles', 'parts', 'cameras'] as const;
  for (const s of sections) {
    const list = cleaned[s];
    if (Array.isArray(list)) {
      list.forEach((item: any) => {
        delete item._uid;
      });
    }
  }

  if (cleaned.ethernet) delete (cleaned.ethernet as any)._uid;
  if (cleaned.ethercat) delete (cleaned.ethercat as any)._uid;

  return cleaned;
}

// Create configuration store
export function createConfigStore() {
  // Private reactive state
  let _configuration = $state<Config | null>(null);
  let _originalConfiguration = $state<Config | null>(null);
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
      
      // Clone default config and inject UI-only _uid
      const config = deepClone(defaultConfig) as unknown as Config;
      injectUIUids(config);
      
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

  function setLoadedConfiguration(loadedConfig: Config, fileName: string) {
    const config = normalizeLoadedConfig(loadedConfig);
    const isValid = validation.validateConfiguration(config);

    if (!isValid) {
      const error = validation.validationError() || 'Invalid configuration from server';
      _configurationError = error;
      _configurationErrorDetails = validation.validationErrorDetails();
      throw new Error(error);
    }

    const version = 'version' in config ? String(config.version) : new Date().toISOString();
    injectUIUids(config);
    _configuration = config;
    _originalConfiguration = deepClone(config);
    _configVersion = version;
    _currentConfigFile = fileName;
    _configurationError = null;
    _configurationErrorDetails = null;
  }

  // Load the currently active configuration from the server
  async function loadFromServer(fileNameFallback = '') {
    try {
      const { config, fileName } = await loadConfiguration();
      setLoadedConfiguration(config, fileName || fileNameFallback || _currentConfigFile || '');
      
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
      // Strip UI-only _uid before sending to backend
      const configToSave = stripUIUids(_configuration);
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

    const modelName = _configuration.groups?.[0]?.model_name;

    if (!modelName) {
      console.warn('Robot model not found in configuration');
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

    if (!modelName || typeof modelName !== 'string' || modelName.trim().length === 0) {
      logger.error('Cannot set robot model: Model name must be a non-empty string');
      return false;
    }

    logger.info(`Setting robot model name: '${modelName}'`);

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
  function updateConfiguration(newConfig: Partial<Config>) {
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
      _configuration = updatedConfig as Config;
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
  // Backend semantics: always appends to the end of the array
  function addComponent(type: ConfigCollectionKey, component: any) {
    const key = toSchemaKey(type);
    if (!_configuration) {
      const error = `Cannot add ${type}: No configuration loaded`;
      logger.error(error);
      return { success: false, error };
    }
    
    try {
      if (!(key in _configuration)) {
        const error = `Cannot add ${type}: Type does not exist in configuration`;
        logger.error(error);
        return { success: false, error };
      }
      
      const configValue = _configuration[key as keyof Config];
      if (!Array.isArray(configValue)) {
        const error = `Cannot add to ${type}: Not an array type`;
        logger.error(error);
        return { success: false, error };
      }
      
      const components = [...configValue];
      const newIndex = components.length;

      // Ensure item has _uid
      const newComponent = {
        ...component,
        _uid: component._uid || nanoid(8)
      };

      // Append to the end of array (matching backend semantics)
      components.push(newComponent);
      
      const update = {} as Partial<Config>;
      (update as any)[key] = components;
      
      const success = updateConfiguration(update);
      if (!success) {
        return { success: false, error: _configurationError || `Failed to update configuration with new ${type}` };
      }
      
      if (DEBUG) console.log(`Added ${type} component at index ${newIndex}`);
      return { success: true, newIndex, item: newComponent };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to add ${type} component:`, errorMessage);
      return { success: false, error: errorMessage };
    }
  }
  
  // Update a component in a configuration array by index
  function updateComponent(type: ConfigCollectionKey, index: number, updates: any) {
    const key = toSchemaKey(type);
    if (!_configuration) {
      logger.error(`Cannot update ${type}: No configuration loaded`);
      return { success: false, error: 'No configuration loaded' };
    }
    
    try {
      if (!(key in _configuration)) {
        logger.error(`Cannot update ${type}: Type does not exist in configuration`);
        return { success: false, error: `Type ${type} does not exist in configuration` };
      }
      
      const configValue = _configuration[key as keyof Config];
      if (!Array.isArray(configValue)) {
        logger.error(`Cannot update ${type}: Not an array type`);
        return { success: false, error: 'Not an array type' };
      }
      
      const components = [...configValue];
      
      if (index < 0 || index >= components.length) {
        logger.error(`Cannot update ${type}: Index ${index} out of range`);
        return { success: false, error: `Index ${index} out of range` };
      }
      
      // Preserve existing _uid
      const currentComponent = components[index];
      const currentUid =
        '_uid' in currentComponent && typeof currentComponent._uid === 'string'
          ? currentComponent._uid
          : undefined;
      components[index] = {
        ...currentComponent,
        ...updates,
        _uid: currentUid || updates._uid || nanoid(8)
      };
      
      const update = {} as Partial<Config>;
      (update as any)[key] = components;
      
      const success = updateConfiguration(update);
      if (!success) {
        return { success: false, error: _configurationError || `Failed to update configuration` };
      }
      
      if (DEBUG) console.log(`Updated ${type} component at index ${index}`);
      return { success: true, index, item: components[index] };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to update ${type} component:`, errorMessage);
      return { success: false, error: errorMessage };
    }
  }
  
  // Check if a component at a given index can be safely removed
  function canRemoveComponent(type: ConfigCollectionKey, index?: number): { allowable: boolean; reason?: string } {
    const key = toSchemaKey(type);
    if (!_configuration) {
      return { allowable: false, reason: 'No configuration loaded' };
    }
    if (!(key in _configuration)) {
      return { allowable: false, reason: `Type ${type} does not exist in configuration` };
    }
    const configValue = _configuration[key as keyof Config];
    if (!Array.isArray(configValue)) {
      return { allowable: false, reason: `${type} is not an array` };
    }
    if (configValue.length === 0) {
      return { allowable: false, reason: `No ${type} components to remove` };
    }

    const lastIdx = configValue.length - 1;
    const targetIdx = index !== undefined ? index : lastIdx;

    // Backend policy: only the last element of an array can be removed
    if (targetIdx !== lastIdx) {
      return {
        allowable: false,
        reason: `Only the last item (index ${lastIdx}) can be removed in this version, not index ${targetIdx}`
      };
    }

    // Cross-entity reference checks
    if (key === 'axes') {
      const groups = _configuration.groups || [];
      for (let gi = 0; gi < groups.length; gi++) {
        if (groups[gi].axs_idx_vec?.includes(targetIdx)) {
          return { allowable: false, reason: `Axis ${targetIdx} is currently assigned to Group ${gi}` };
        }
      }
      const cycles = _configuration.cycles || [];
      for (let ci = 0; ci < cycles.length; ci++) {
        if (cycles[ci].start_signal?.axs_idx === targetIdx || cycles[ci].done_signal?.axs_idx === targetIdx) {
          return { allowable: false, reason: `Axis ${targetIdx} is referenced by Cycle ${ci} I/O signals` };
        }
      }
    } else if (key === 'cameras') {
      const conveyors = _configuration.conveyors || [];
      for (let ci = 0; ci < conveyors.length; ci++) {
        if (conveyors[ci].cam_idx_vec?.includes(targetIdx)) {
          return { allowable: false, reason: `Camera ${targetIdx} is used by Conveyor ${ci}` };
        }
      }
      const containers = _configuration.containers || [];
      for (let ci = 0; ci < containers.length; ci++) {
        if (containers[ci].cam_idx_vec?.includes(targetIdx)) {
          return { allowable: false, reason: `Camera ${targetIdx} is used by Container ${ci}` };
        }
      }
    } else if (key === 'parts') {
      const cycles = _configuration.cycles || [];
      for (let ci = 0; ci < cycles.length; ci++) {
        if (cycles[ci].prt_idx === targetIdx) {
          return { allowable: false, reason: `Part ${targetIdx} is used by Cycle ${ci}` };
        }
      }
    } else if (key === 'conveyors') {
      const cycles = _configuration.cycles || [];
      for (let ci = 0; ci < cycles.length; ci++) {
        if (cycles[ci].cnv_idx === targetIdx) {
          return { allowable: false, reason: `Conveyor ${targetIdx} is used by Cycle ${ci}` };
        }
      }
    } else if (key === 'containers') {
      const cycles = _configuration.cycles || [];
      for (let ci = 0; ci < cycles.length; ci++) {
        if (cycles[ci].cnt_idx === targetIdx) {
          return { allowable: false, reason: `Container ${targetIdx} is used by Cycle ${ci}` };
        }
      }
    } else if (key === 'groups') {
      const cycles = _configuration.cycles || [];
      for (let ci = 0; ci < cycles.length; ci++) {
        if (cycles[ci].grp_idx === targetIdx) {
          return { allowable: false, reason: `Group ${targetIdx} is used by Cycle ${ci}` };
        }
      }
    }

    return { allowable: true };
  }

  // Remove a component from a configuration array (supports explicit index, defaults to last)
  function removeComponent(type: ConfigCollectionKey, index?: number) {
    const key = toSchemaKey(type);
    if (!_configuration) {
      const error = `Cannot remove ${type}: No configuration loaded`;
      logger.error(error);
      return { success: false, error };
    }
    
    try {
      if (!(key in _configuration)) {
        const error = `Cannot remove ${type}: Type does not exist in configuration`;
        logger.error(error);
        return { success: false, error };
      }
      
      const configValue = _configuration[key as keyof Config];
      if (!Array.isArray(configValue)) {
        const error = `Cannot remove ${type}: Not an array type`;
        logger.error(error);
        return { success: false, error };
      }
      
      const lastIdx = configValue.length - 1;
      const targetIdx = index !== undefined ? index : lastIdx;
      
      const check = canRemoveComponent(type, targetIdx);
      if (!check.allowable) {
        const error = check.reason || 'Removal not allowed';
        logger.error(`Cannot remove ${type} at index ${targetIdx}: ${error}`);
        return { success: false, error };
      }
      
      const components = [...configValue];
      components.pop();
      
      const update = {} as Partial<Config>;
      (update as any)[key] = components;
      
      const success = updateConfiguration(update);
      if (!success) {
        return { success: false, error: _configurationError || `Failed to update configuration after removal` };
      }
      
      if (DEBUG) console.log(`Removed last ${type} component (index ${targetIdx})`);
      return { success: true, removedIndex: targetIdx };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to remove ${type} component:`, errorMessage);
      return { success: false, error: errorMessage };
    }
  }

  // Remove the last component from a configuration array
  function removeLastComponent(type: ConfigCollectionKey) {
    return removeComponent(type);
  }

  // Reset store to initial state
  function reset() {
    _configuration = null;
    _originalConfiguration = null;
    _configVersion = null;
    _configurationError = null;
    _configurationErrorDetails = null;
    
    if (DEBUG) console.log('Config store reset to initial state');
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
    canRemoveComponent,
    removeComponent,
    removeLastComponent
  };
}

// Create and export config store instance
export const config = createConfigStore();
