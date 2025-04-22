/**
 * Enhanced controller store with proper change tracking and optimistic updates
 */
import { writable, derived, get } from 'svelte/store';
import type { Writable, Readable } from 'svelte/store';
import type { Controller, Axis, Group, Camera, Conveyor, Part, Ethernet, Ethercat } from './controller';
import { sampleController } from './controller';
import useApiStore from './useApiStore';
import { ApiError } from '$lib/api/types';
import type { ApiResponse } from '$lib/api/types';

// Empty controller for initialization
const emptyController: Controller = {
  ethernet: {
    prioritize_usr_space_eth_drv: false,
  },
  ethercat: {
    esi_file_path: '',
    prioritize_esi_config: false,
    cycle_time: 0,
    shift_time: 0,
  },
  axes: [],
  groups: [],
  cameras: [],
  conveyors: [],
  parts: [],
};

/**
 * Helper function to deep clone an object
 */
function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Helper function to check if two objects are deeply equal
 */
function isEqual(obj1: any, obj2: any): boolean {
  return JSON.stringify(obj1) === JSON.stringify(obj2);
}

/**
 * Create the enhanced controller store
 */
const createControllerStore = () => {
  // Main controller state
  const controller: Writable<Controller> = writable<Controller>(emptyController);
  
  // Original state for tracking changes
  const originalController: Writable<Controller> = writable<Controller>(emptyController);
  
  // Loading and error states
  const loading: Writable<boolean> = writable<boolean>(false);
  const error: Writable<ApiError | Error | null> = writable<ApiError | Error | null>(null);
  
  // Derived store for tracking changes
  const hasChanges: Readable<boolean> = derived(
    [controller, originalController],
    ([$controller, $originalController]) => {
      return !isEqual($controller, $originalController);
    }
  );

  /**
   * Initialize the controller store
   * @param useApi Whether to fetch from API or use sample data
   */
  const initialize = async (useApi: boolean = true): Promise<boolean> => {
    loading.set(true);
    error.set(null);
    
    try {
      if (useApi) {
        const apiStore = useApiStore;
        const config = await apiStore.getConfig();
        controller.set(config);
        originalController.set(deepClone(config));
      } else {
        controller.set(sampleController);
        originalController.set(deepClone(sampleController));
      }
      return true;
    } catch (err) {
      console.error('Error initializing controller store:', err);
      error.set(err instanceof Error ? err : new Error(String(err)));
      controller.set(sampleController);
      originalController.set(deepClone(sampleController));
      return false;
    } finally {
      loading.set(false);
    }
  };

  /**
   * Save all changes to the API
   */
  const saveChanges = async (): Promise<boolean> => {
    loading.set(true);
    error.set(null);
    
    try {
      const apiStore = useApiStore;
      const $controller = get(controller);
      const response = await apiStore.setConfig($controller);
      
      if (response.success) {
        originalController.set(deepClone($controller));
        return true;
      } else {
        error.set(new Error(response.message || 'Failed to save configuration'));
        return false;
      }
    } catch (err) {
      console.error('Error saving controller changes:', err);
      error.set(err instanceof Error ? err : new Error(String(err)));
      return false;
    } finally {
      loading.set(false);
    }
  };

  /**
   * Reset changes to original values
   */
  const resetChanges = (): void => {
    const $originalController = get(originalController);
    controller.set(deepClone($originalController));
  };

  /**
   * Update Ethernet configuration
   */
  const updateEthernetConfig = async (config: Ethernet): Promise<boolean> => {
    loading.set(true);
    error.set(null);
    
    // Store current state for potential rollback
    const currentState = get(controller);
    
    try {
      // Optimistically update the UI
      controller.update($controller => ({
        ...$controller,
        ethernet: {
          ...$controller.ethernet,
          ...config
        }
      }));
      
      // Save changes
      const success = await saveChanges();
      if (!success) {
        // Rollback on failure
        controller.set(currentState);
      }
      
      return success;
    } catch (err) {
      // Rollback on error
      controller.set(currentState);
      error.set(err instanceof Error ? err : new Error(String(err)));
      return false;
    } finally {
      loading.set(false);
    }
  };

  /**
   * Update EtherCAT configuration
   */
  const updateEthercatConfig = async (config: Ethercat): Promise<boolean> => {
    loading.set(true);
    error.set(null);
    
    // Store current state for potential rollback
    const currentState = get(controller);
    
    try {
      // Optimistically update the UI
      controller.update($controller => ({
        ...$controller,
        ethercat: {
          ...$controller.ethercat,
          ...config
        }
      }));
      
      // Save changes
      const success = await saveChanges();
      if (!success) {
        // Rollback on failure
        controller.set(currentState);
      }
      
      return success;
    } catch (err) {
      // Rollback on error
      controller.set(currentState);
      error.set(err instanceof Error ? err : new Error(String(err)));
      return false;
    } finally {
      loading.set(false);
    }
  };

  /**
   * Add a new axis
   */
  const addAxis = async (axis: Axis): Promise<boolean> => {
    loading.set(true);
    error.set(null);
    
    // Store current state for potential rollback
    const currentState = get(controller);
    
    try {
      // Optimistically update the UI
      controller.update($controller => ({
        ...$controller,
        axes: [...$controller.axes, axis]
      }));
      
      // Call the API
      const apiStore = useApiStore;
      const response = await apiStore.appendAxis(axis);
      
      if (response.success) {
        // Update original state to reflect saved changes
        originalController.set(get(controller));
        return true;
      } else {
        // Rollback on failure
        controller.set(currentState);
        error.set(new Error(response.message || 'Failed to add axis'));
        return false;
      }
    } catch (err) {
      // Rollback on error
      controller.set(currentState);
      error.set(err instanceof Error ? err : new Error(String(err)));
      return false;
    } finally {
      loading.set(false);
    }
  };

  /**
   * Update an existing axis
   */
  const updateAxis = async (index: number, axis: Axis): Promise<boolean> => {
    loading.set(true);
    error.set(null);
    
    // Store current state for potential rollback
    const currentState = get(controller);
    
    try {
      // Optimistically update the UI
      controller.update($controller => {
        if (index < 0 || index >= $controller.axes.length) {
          throw new Error(`Invalid axis index: ${index}`);
        }
        
        const axes = [...$controller.axes];
        axes[index] = { ...axes[index], ...axis };
        
        return {
          ...$controller,
          axes
        };
      });
      
      // Call the API
      const apiStore = useApiStore;
      const response = await apiStore.updateAxis(axis);
      
      if (response.success) {
        // Update original state to reflect saved changes
        originalController.set(get(controller));
        return true;
      } else {
        // Rollback on failure
        controller.set(currentState);
        error.set(new Error(response.message || 'Failed to update axis'));
        return false;
      }
    } catch (err) {
      // Rollback on error
      controller.set(currentState);
      error.set(err instanceof Error ? err : new Error(String(err)));
      return false;
    } finally {
      loading.set(false);
    }
  };

  /**
   * Remove the last axis
   */
  const removeLastAxis = async (): Promise<boolean> => {
    loading.set(true);
    error.set(null);
    
    // Store current state for potential rollback
    const currentState = get(controller);
    const $controller = get(controller);
    
    if ($controller.axes.length === 0) {
      error.set(new Error('No axes to remove'));
      loading.set(false);
      return false;
    }
    
    try {
      // Optimistically update the UI
      controller.update($controller => ({
        ...$controller,
        axes: $controller.axes.slice(0, -1)
      }));
      
      // Call the API
      const apiStore = useApiStore;
      const response = await apiStore.removeLastAxis();
      
      if (response.success) {
        // Update original state to reflect saved changes
        originalController.set(get(controller));
        return true;
      } else {
        // Rollback on failure
        controller.set(currentState);
        error.set(new Error(response.message || 'Failed to remove axis'));
        return false;
      }
    } catch (err) {
      // Rollback on error
      controller.set(currentState);
      error.set(err instanceof Error ? err : new Error(String(err)));
      return false;
    } finally {
      loading.set(false);
    }
  };

  // Similar methods for other configuration sections (groups, cameras, conveyors, parts)
  // These would follow the same pattern as the axis methods above

  return {
    subscribe: controller.subscribe,
    initialize,
    saveChanges,
    resetChanges,
    hasChanges,
    loading: { subscribe: loading.subscribe },
    error: { subscribe: error.subscribe },
    updateEthernetConfig,
    updateEthercatConfig,
    addAxis,
    updateAxis,
    removeLastAxis,
    // Additional methods for other configuration sections
  };
};

// Create and export the store
export const controllerStore = createControllerStore();
