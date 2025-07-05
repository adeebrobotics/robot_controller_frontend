// Controller ethercat store
import { logger } from '$lib/utils/logger';
import { config } from './config.svelte';
import type { Ethernet, Ethercat } from '$lib/types/controller.types';

// Re-export types
export type { Ethernet, Ethercat };

function createEthercatStore() {
  // Get ethernet configuration
  function getEthernetConfig() {
    const configuration = config.configuration();
    return configuration?.ethernet || null;
  }

  // Get ethercat configuration
  function getEthercatConfig() {
    const configuration = config.configuration();
    return configuration?.ethercat || null;
  }

  return {
    // Get ethernet configuration
    getEthernetConfig,
    
    // Get ethercat configuration
    getEthercatConfig,
    
    // Update ethernet configuration
    updateEthernetConfig: (ethernetConfig: Partial<Ethernet>) => {
      const configuration = config.configuration();
      if (!configuration) {
        logger.error('Cannot update ethernet configuration: No configuration loaded');
        return false;
      }
      
      // Update configuration with new ethernet config
      const newConfig = { 
        ethernet: { 
          ...configuration.ethernet,
          ...ethernetConfig 
        } 
      };
      
      const result = config.updateConfiguration(newConfig);
      if (result) {
        logger.debug('Updated ethernet configuration');
      } else {
        logger.error('Failed to update ethernet configuration');
      }
      return result;
    },
    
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
    
    // Update both ethernet and ethercat configuration
    updateNetworkConfig: (ethernetConfig: Partial<Ethernet>, ethercatConfig: Partial<Ethercat>) => {
      const configuration = config.configuration();
      if (!configuration) {
        logger.error('Cannot update network configuration: No configuration loaded');
        return false;
      }
      
      // Update configuration with new network configs
      const newConfig = { 
        ethernet: { 
          ...configuration.ethernet,
          ...ethernetConfig 
        },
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
