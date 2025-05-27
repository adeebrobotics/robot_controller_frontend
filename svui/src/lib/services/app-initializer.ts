import { logger } from '$lib/logger';
import { isSimulation, isConnected, serverStore } from '$lib/stores/server';
import { robotState } from '$lib/stores/robotState';
import { robotLoader } from '$lib/services/robot_loader';
import { systemService } from './system.service';
import { controller } from '$lib/stores/controller';
import { initPositionUpdater } from './position-updater';
import { get } from 'svelte/store';
import { motionService } from '$lib/services/motion.service';
import { sim3dStore } from '$lib/stores/sim3d';

/**
 * Application Initializer Service
 * 
 * This service handles the complete initialization sequence for the application,
 * including stores, services, connections, and resources.
 * 
 * It provides a central point for starting up the application in the correct sequence.
 */

/**
 * Application initialization status
 */
export enum InitStatus {
  NotStarted = 'not_started',
  Initializing = 'initializing',
  ServerConnecting = 'server_connecting',
  LoadingConfiguration = 'loading_configuration',
  InitializingModels = 'initializing_models',
  InitializingServices = 'initializing_services',
  Complete = 'complete',
  Failed = 'failed'
}

/**
 * Configuration for initialization
 */
export interface InitializationConfig {
  serverUrl?: string;
  serverPort?: string;
  simulationMode?: boolean;
  defaultModelType?: string;
}

let currentStatus: InitStatus = InitStatus.NotStarted;
let lastError: Error | null = null;

/**
 * Get the current initialization status
 */
export function getInitStatus(): { status: InitStatus; error: Error | null } {
  return { status: currentStatus, error: lastError };
}

/**
 * Initialize the entire application
 * This orchestrates all initialization steps in the correct sequence
 */
export async function initializeApplication(config?: InitializationConfig): Promise<boolean> {
  try {
    currentStatus = InitStatus.Initializing;
    lastError = null;
    
    logger.info('Starting application initialization');
    
    // Step 1: Initialize server connection
    currentStatus = InitStatus.ServerConnecting;
    logger.debug('Initializing server connection...');
    
    // Set simulation mode if specified
    if (config?.simulationMode !== undefined) {
      serverStore.setSimulationMode(config.simulationMode);
    }
    
    // If we're not in simulation mode, we need to connect to the server
    if (!get(isSimulation)) {
      // Set connection details if provided
      if (config?.serverUrl && config?.serverPort) {
        serverStore.setConnectionInitiated(config.serverUrl, config.serverPort);
      }
      
      // Check connection to server
      await serverStore.checkConnection();
      
      if (!get(isConnected)) {
        throw new Error('Failed to connect to server');
      }
      
      logger.info('Server connection established');
    } else {
      logger.info('Operating in simulation mode');
    }
    
    // Step 2: Load configuration
    currentStatus = InitStatus.LoadingConfiguration;
    logger.debug('Loading configuration...');
    
    if (!get(isSimulation)) {
      // Load configuration from server
      await controller.loadFromServer();
      logger.info('Configuration loaded from server');
    } else {
      // In simulation mode, load the default configuration
      controller.loadDefaultConfig();
      logger.info('Default configuration loaded for simulation mode');
    }
    
    // Step 3: Initialize models
    currentStatus = InitStatus.InitializingModels;
    logger.debug('Initializing robot models...');
    
    // Determine the model type to initialize
    const modelType = config?.defaultModelType || 'ARC1000';
    
    // Initialize the model in the sim3dStore
    await sim3dStore.initializeModel(modelType);
    logger.info(`Initialized model: ${modelType}`);
    
    // Step 4: Initialize services
    currentStatus = InitStatus.InitializingServices;
    logger.debug('Initializing services...');
    
    // Initialize the position updater service
    initPositionUpdater();
    logger.info('Position updater service initialized');
    
    // Initialization complete
    currentStatus = InitStatus.Complete;
    logger.info('Application initialization complete');
    
    return true;
  } catch (error) {
    currentStatus = InitStatus.Failed;
    lastError = error instanceof Error ? error : new Error(String(error));
    
    logger.error('Application initialization failed:', error);
    return false;
  }
}

/**
 * Clean up application resources
 * This should be called during application shutdown
 */
export function cleanupApplication(): void {
  logger.info('Cleaning up application resources...');
  
  // Reset the robot state
  robotState.reset();
  
  // Clean up robot models
  // Get the list of supported models and dispose each one
  const supportedModels = robotLoader.getSupportedModels();
  supportedModels.forEach(modelName => {
    robotLoader.disposeModel(modelName);
  });
  
  // If we have a custom model in the store, dispose that too
  const state = get(sim3dStore);
  if (state.modelName && !supportedModels.includes(state.modelName)) {
    robotLoader.disposeModel(state.modelName);
  }
  
  // Additional cleanup as needed
  
  logger.info('Application cleanup complete');
} 