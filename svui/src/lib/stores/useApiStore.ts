/**
 * API Store for managing the connection to the server API
 * and providing an interface for making API calls
 */

import { writable, get } from 'svelte/store';
import ARCApi from '$lib/api/arc';
import type { Axis, Camera, Conveyor, Group, Part, Controller } from './controller';

interface ApiState {
  api: ARCApi | null;
  isConnected: boolean;
  isConnecting: boolean;
  error: Error | null;
  data: any | null;
  lastUpdated: Date | null;
}

// Initialize the store with default values
const createApiStore = () => {
  const { subscribe, set, update } = writable<ApiState>({
    api: null,
    isConnected: false,
    isConnecting: false,
    error: null,
    data: null,
    lastUpdated: null
  });

  // Initialize the API connection
  const initialize = (ip: string, port: number, timeout: number = 1000) => {
    update(state => ({ ...state, isConnecting: true, error: null }));
    
    try {
      const api = new ARCApi(ip, port, timeout);
      update(state => ({ ...state, api }));
      
      // Attempt to connect
      return connectToApi();
    } catch (error) {
      const typedError = error instanceof Error ? error : new Error(String(error));
      update(state => ({
        ...state,
        isConnecting: false,
        error: typedError
      }));
      return Promise.reject(typedError);
    }
  };

  // Connect to the API
  const connectToApi = async () => {
    const state = get({ subscribe });
    if (!state.api) {
      const error = new Error('API not initialized');
      update(s => ({ ...s, error, isConnecting: false }));
      return Promise.reject(error);
    }

    try {
      const success = await state.api.connect();
      update(s => ({
        ...s,
        isConnected: success,
        isConnecting: false,
        error: success ? null : new Error('Failed to connect to API'),
        lastUpdated: new Date()
      }));
      return success;
    } catch (error) {
      const typedError = error instanceof Error ? error : new Error(String(error));
      update(s => ({
        ...s,
        isConnected: false,
        isConnecting: false,
        error: typedError,
        lastUpdated: new Date()
      }));
      return Promise.reject(typedError);
    }
  };

  // Set simulation mode
  const setSimulationMode = (mode: boolean) => {
    const state = get({ subscribe });
    if (!state.api) {
      const error = new Error('API not initialized');
      update(s => ({ ...s, error }));
      return Promise.reject(error);
    }

    state.api.simulationMode = mode;
    update(s => ({ ...s, lastUpdated: new Date() }));
    return Promise.resolve(true);
  };

  // Generic function to handle API calls
  const callApi = async <T>(apiMethod: () => Promise<T>, actionName: string): Promise<T> => {
    const state = get({ subscribe });
    if (!state.api) {
      const error = new Error('API not initialized');
      update(s => ({ ...s, error }));
      return Promise.reject(error);
    }

    update(s => ({ ...s, error: null }));
    
    try {
      const response = await apiMethod();
      update(s => ({
        ...s,
        data: response,
        lastUpdated: new Date()
      }));
      return response;
    } catch (error) {
      const typedError = error instanceof Error ? error : new Error(`Error in ${actionName}: ${String(error)}`);
      update(s => ({ ...s, error: typedError }));
      return Promise.reject(typedError);
    }
  };

  // Network API calls
  const initNetwork = () => {
    const state = get({ subscribe });
    return callApi(() => state.api!.initNetwork(), 'initNetwork');
  };

  const getNetworkState = () => {
    const state = get({ subscribe });
    return callApi(() => state.api!.getNetworkState(), 'getNetworkState');
  };

  const setNetworkMode = (mode: 'op' | 'preOp') => {
    const state = get({ subscribe });
    return callApi(() => state.api!.setNetworkMode(mode), 'setNetworkMode');
  };

  // Configuration API calls
  const getConfig = () => {
    const state = get({ subscribe });
    return callApi(() => state.api!.getConfig(), 'getConfig');
  };

  const setConfig = (config: Controller) => {
    const state = get({ subscribe });
    return callApi(() => state.api!.setConfig(config), 'setConfig');
  };

  // Axes API calls
  const getAxes = () => {
    const state = get({ subscribe });
    return callApi(() => state.api!.getAxes(), 'getAxes');
  };

  const getAxis = (idx: number) => {
    const state = get({ subscribe });
    return callApi(() => state.api!.getAxis(idx), 'getAxis');
  };

  const appendAxis = (data: Axis) => {
    const state = get({ subscribe });
    return callApi(() => state.api!.appendAxis(data), 'appendAxis');
  };

  const updateAxis = (data: Axis) => {
    const state = get({ subscribe });
    return callApi(() => state.api!.updateAxis(data), 'updateAxis');
  };

  const removeLastAxis = () => {
    const state = get({ subscribe });
    return callApi(() => state.api!.removeLastAxis(), 'removeLastAxis');
  };

  // Cameras API calls
  const getCameras = () => {
    const state = get({ subscribe });
    return callApi(() => state.api!.getCameras(), 'getCameras');
  };

  const getCamera = (idx: number) => {
    const state = get({ subscribe });
    return callApi(() => state.api!.getCamera(idx), 'getCamera');
  };

  const appendCamera = (data: Camera) => {
    const state = get({ subscribe });
    return callApi(() => state.api!.appendCamera(data), 'appendCamera');
  };

  const updateCamera = (data: Camera) => {
    const state = get({ subscribe });
    return callApi(() => state.api!.updateCamera(data), 'updateCamera');
  };

  const removeLastCamera = () => {
    const state = get({ subscribe });
    return callApi(() => state.api!.removeLastCamera(), 'removeLastCamera');
  };

  // Conveyors API calls
  const getConveyors = () => {
    const state = get({ subscribe });
    return callApi(() => state.api!.getConveyors(), 'getConveyors');
  };

  const getConveyor = (idx: number) => {
    const state = get({ subscribe });
    return callApi(() => state.api!.getConveyor(idx), 'getConveyor');
  };

  const appendConveyor = (data: Conveyor) => {
    const state = get({ subscribe });
    return callApi(() => state.api!.appendConveyor(data), 'appendConveyor');
  };

  const updateConveyor = (data: Conveyor) => {
    const state = get({ subscribe });
    return callApi(() => state.api!.updateConveyor(data), 'updateConveyor');
  };

  const removeLastConveyor = () => {
    const state = get({ subscribe });
    return callApi(() => state.api!.removeLastConveyor(), 'removeLastConveyor');
  };

  // Groups API calls
  const getGroups = () => {
    const state = get({ subscribe });
    return callApi(() => state.api!.getGroups(), 'getGroups');
  };

  const getGroup = (idx: number) => {
    const state = get({ subscribe });
    return callApi(() => state.api!.getGroup(idx), 'getGroup');
  };

  const appendGroup = (data: Group) => {
    const state = get({ subscribe });
    return callApi(() => state.api!.appendGroup(data), 'appendGroup');
  };

  const updateGroup = (data: Group) => {
    const state = get({ subscribe });
    return callApi(() => state.api!.updateGroup(data), 'updateGroup');
  };

  const removeLastGroup = () => {
    const state = get({ subscribe });
    return callApi(() => state.api!.removeLastGroup(), 'removeLastGroup');
  };

  // Reset the store
  const reset = () => {
    set({
      api: null,
      isConnected: false,
      isConnecting: false,
      error: null,
      data: null,
      lastUpdated: null
    });
  };

  return {
    subscribe,
    initialize,
    connectToApi,
    setSimulationMode,
    reset,
    // Network API
    initNetwork,
    getNetworkState,
    setNetworkMode,
    // Configuration API
    getConfig,
    setConfig,
    // Axes API
    getAxes,
    getAxis,
    appendAxis,
    updateAxis,
    removeLastAxis,
    // Cameras API
    getCameras,
    getCamera,
    appendCamera,
    updateCamera,
    removeLastCamera,
    // Conveyors API
    getConveyors,
    getConveyor,
    appendConveyor,
    updateConveyor,
    removeLastConveyor,
    // Groups API
    getGroups,
    getGroup,
    appendGroup,
    updateGroup,
    removeLastGroup
  };
};

// Create and export the store
const useApiStore = createApiStore();
export default useApiStore;
