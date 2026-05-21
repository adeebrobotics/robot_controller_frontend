// Controller ethercat store
import { logger } from '$lib/utils/logger';
import { config } from './config.svelte';
import type { Ethercat } from '$lib/types/controller.types';

// Re-export types
export type { Ethercat };

function createEthercatStore() {

  // Get ethercat configuration
  function getEthercatConfig(): Ethercat | null {
    const cfg = config.configuration();
    return cfg?.ethercat || null;
  }
  

  // Update ethercat configuration
  function updateEthercatConfig(ethercat: Ethercat): boolean {
    try {
      const cfg = config.configuration();
      if (!cfg) {
        logger.error('No configuration loaded');
        return false;
      }

    // Use the config store's update method instead of direct mutation
    const success = config.updateConfiguration({
      ethercat: { ...ethercat }
    });

    if (success) {
      logger.info('Ethercat configuration updated', ethercat);
    }

      return success;
    } catch (error) {
      logger.error('Failed to update ethercat configuration', error);
      return false;
    }
  }

  // Validate ethercat configuration
  function validateEthercatConfig(
    ethercat: Ethercat
  ): { valid: boolean; errors: string[] } {

    const errors: string[] = [];

    // Example validation
    if (!ethercat) {
      errors.push('Ethercat configuration is missing');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  // Reset ethercat to default values
  function resetEthercatConfig(): Ethercat {
    return {
      // Put default Ethercat values here
    } as Ethercat;
  }

  // Partial update
  function updateNetworkConfig(
    ethercatConfig: Partial<Ethercat>
  ): boolean {

    const configuration = config.configuration();
    if (!configuration) {
      logger.error('No configuration loaded');
      return false;
    }

    const newConfig = {
      ethercat: {
        ...configuration.ethercat,
        ...ethercatConfig
      }
    };

    return config.updateConfiguration(newConfig);
  }

  return {
    getEthercatConfig,
    updateEthercatConfig,
    validateEthercatConfig,
    resetEthercatConfig,
    updateNetworkConfig
  };
}

export const ethercat = createEthercatStore();
