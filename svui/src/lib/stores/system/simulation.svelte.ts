import { connection } from './connection.svelte';

let _isSimulationMode = $state(false);

/**
 * Get the current simulation mode state
 */
export function isSimulationMode() {
  return _isSimulationMode;
}

/**
 * Set the simulation mode state
 */
export function setSimulationMode(active: boolean) {
  _isSimulationMode = active;
  connection.handleSimulationModeChange();
}