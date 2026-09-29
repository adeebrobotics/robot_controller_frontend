// Controller store index
import { DEBUG } from '$lib/config/debug';
import { logger } from '$lib/utils/logger';
import { server } from './runtime/server.svelte';
import { config } from './config.svelte';
import { validation } from './validation.svelte';
import { axis } from './axis.svelte';
import { ethercat } from './ethercat.svelte';
import { camera } from './camera.svelte';
import { part } from './part.svelte';
import { conveyor } from './conveyor.svelte';
import { container } from './container.svelte';
import { group } from './group.svelte';
import { cycle } from './cycles.svelte';
import { controllerStatus } from './runtime/status.svelte';
import { ethernet } from './ethernet.svelte';

// Import system store for connection functionality
import { connection as systemConnection } from '$lib/stores/system/index.svelte';

// Re-export types
export * from './types';

// Re-export store components
export {
  config,
  validation as ControllerValidation,
  server as ControllerServer,
  axis as ControllerAxis,
  ethercat as ControllerEthercat,
  ethernet as ControllerEthernet,
  camera as ControllerCamera,
  part as ControllerPart,
  conveyor as ControllerConveyor,
  container as ControllerContainer,
  group as ControllerGroup,
  cycle as ControllerCycle,
  controllerStatus as ControllerStatus,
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
  availableConfigFiles: config.availableConfigFiles,
  currentConfigFile: config.currentConfigFile,
  loadDefaultConfig: config.loadDefaultConfig,
  loadFromServer: config.loadFromServer,
  writeToServer: config.writeToServer,
  listConfigFiles: config.listConfigFiles,
  resetConfig: config.resetConfig,
  getRobotModelName: config.getRobotModelName,
  setRobotModelName: config.setRobotModelName,
  
  // Component removal & check methods
  canRemoveComponent: config.canRemoveComponent,
  removeComponent: config.removeComponent,
  removeLastComponent: config.removeLastComponent,

  // Axis management
  getAxes: axis.getAxes,
  getAxis: axis.getAxis,
  createNewAxis: axis.createNewAxis,
  addAxis: axis.addAxis,
  updateAxis: axis.updateAxis,
  canRemoveAxis: axis.canRemoveAxis,
  removeAxis: axis.removeAxis,
  removeLastAxis: axis.removeLastAxis,

  // Ethernet management 
  getEthernetConfig: ethernet.getEthernetConfig,
  updateEthernetConfig: ethernet.updateEthernetConfig,
   
  // Ethercat management
  getEthercatConfig: ethercat.getEthercatConfig,
  updateEthercatConfig: ethercat.updateEthercatConfig,
  updateNetworkConfig: ethercat.updateNetworkConfig,
  
  // Camera management
  getCameras: camera.getCameras,
  getCamera: camera.getCamera,
  getCameraIndex: camera.getCameraIndex,
  createNewCamera: camera.createNewCamera,
  isCameraIdDuplicate: camera.isCameraIdDuplicate,
  addCamera: camera.addCamera,
  updateCamera: camera.updateCamera,
  canRemoveCamera: camera.canRemoveCamera,
  removeCamera: camera.removeCamera,
  removeLastCamera: camera.removeLastCamera,
  
  // Part management
  getParts: part.getParts,
  getPart: part.getPart,
  getPartIndex: part.getPartIndex,
  createNewPart: part.createNewPart,
  addPart: part.addPart,
  updatePart: part.updatePart,
  canRemovePart: part.canRemovePart,
  removePart: part.removePart,
  removeLastPart: part.removeLastPart,
  
  // Conveyor management
  getConveyors: conveyor.getConveyors,
  getConveyor: conveyor.getConveyor,
  getConveyorIndex: conveyor.getConveyorIndex,
  createNewConveyor: conveyor.createNewConveyor,
  addConveyor: conveyor.addConveyor,
  updateConveyor: conveyor.updateConveyor,
  canRemoveConveyor: conveyor.canRemoveConveyor,
  removeConveyor: conveyor.removeConveyor,
  removeLastConveyor: conveyor.removeLastConveyor,

  // Container management
  getContainers: container.getContainers,
  getContainer: container.getContainer,
  getContainerIndex: container.getContainerIndex,
  createNewContainer: container.createNewContainer,
  addContainer: container.addContainer,
  updateContainer: container.updateContainer,
  canRemoveContainer: container.canRemoveContainer,
  removeContainer: container.removeContainer,
  removeLastContainer: container.removeLastContainer,

  // Group management
  getGroups: group.getGroups,
  getGroup: group.getGroup,
  createNewGroup: group.createNewGroup,
  addGroup: group.addGroup,
  updateGroup: group.updateGroup,
  canRemoveGroup: group.canRemoveGroup,
  removeGroup: group.removeGroup,
  removeLastGroup: group.removeLastGroup,

  // Cycle management
  getCycles: cycle.getCycles,
  getCycle: cycle.getCycle,
  getCycleIndex: cycle.getCycleIndex,
  createNewCycle: cycle.createNewCycle,
  addCycle: cycle.addCycle,
  updateCycle: cycle.updateCycle,
  canRemoveCycle: cycle.canRemoveCycle,
  removeCycle: cycle.removeCycle,
  removeLastCycle: cycle.removeLastCycle,
  
  // Connection functionality from system store
  isConnected: () => systemConnection.isConnected(),
  connectionError: systemConnection.connectionError,
  
  // Check connection status using system store
  checkConnection: async () => {
    return {
      connected: systemConnection.isConnected(),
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
    if (DEBUG) console.log('Controller store reset to initial state');
  }
};
