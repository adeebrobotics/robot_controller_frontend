// Controller ethernet store
import { config } from './config.svelte';
import type { Ethernet } from '$lib/types/config.types';
import { logger } from '$lib/utils/logger';

// Re-export types
export type { Ethernet };

// Get the ethernet configuration
export function getEthernetConfig(): Ethernet | null {
  const cfg = config.configuration();
  return cfg?.ethernet || null;
}

// Update the ethernet configuration
export function updateEthernetConfig(ethernet: Ethernet): boolean {
  try {
    const cfg = config.configuration();
    if (!cfg) {
      logger.error('No configuration available');
      return false;
    }

    // Use the config store's update method instead of direct mutation
    const success = config.updateConfiguration({
      ethernet: { ...ethernet }
    });

    if (success) {
      logger.info('Ethernet configuration updated', ethernet);
    }

    return success;
  } catch (error) {
    logger.error('Failed to update ethernet configuration', error);
    return false;
  }
}

// Validate ethernet configuration
export function validateEthernetConfig(ethernet: Ethernet): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (ethernet.interface_name !== null && ethernet.interface_name.trim() === '') {
    errors.push('Interface name must be null or a non-empty interface name');
  }

  if (ethernet.prioritize_usr_space_eth_drv === undefined || ethernet.prioritize_usr_space_eth_drv === null) {
    errors.push('Prioritize user space ethernet driver must be set');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

// Reset ethernet to default values
export function resetEthernetConfig(): Ethernet {
  return {
    interface_name: null,
    prioritize_usr_space_eth_drv: false
  };
}

// Export as object for convenience (compatible with your index.svelte.ts)
export const ethernet = {
  getEthernetConfig,
  updateEthernetConfig,
};