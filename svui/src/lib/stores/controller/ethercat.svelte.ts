// Controller ethercat store
import { logger } from '$lib/utils/logger';
import { config } from './config.svelte';
import type { Ethercat } from '$lib/types/controller.types';

// Re-export types
export type { Ethercat };

function createEthercatStore() {
 // Get ethercat configuration
 function getEthercatConfig() {
  const configuration = config.configuration();
  return configuration?.ethercat || null;
 } return { 
    // Get ethercat configuration
    getEthercatConfig,
    
    // Update ethercat configuration
    updateEthercatConfig: (ethercatConfig: Partial<Ethercat>) => {
      const configuration = config.configuration();
      if (!configuration) {
        logger.error('Cannot update ethercat configuration: No configuration loaded');
        return false;
      }
      
      // Update configuration with new ethercat config
      const newConfig = { 
        ethercat: { 
          ...configuration.ethercat,
          ...ethercatConfig 
        } 
      };
      
      const result = config.updateConfiguration(newConfig);
      if (result) {
        logger.debug('Updated ethercat configuration');
      } else {
        logger.error('Failed to update ethercat configuration');
      }
      return result;
    },
    
    // Update ethercat configuration
    updateNetworkConfig: (ethercatConfig: Partial<Ethercat>) => {
      const configuration = config.configuration();
      if (!configuration) {
        logger.error('Cannot update network configuration: No configuration loaded');
        return false;
      }
      
      // Update configuration with new network configs
      const newConfig = { 
        ethercat: { 
          ...configuration.ethercat,
          ...ethercatConfig 
        }
      };
      
      const result = config.updateConfiguration(newConfig);
      if (result) {
        logger.debug('Updated network configuration');
      } else {
        logger.error('Failed to update network configuration');
      }
      return result;
    }
  };
}

export const ethercat = createEthercatStore();
