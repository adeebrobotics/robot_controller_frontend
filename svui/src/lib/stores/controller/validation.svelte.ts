// Controller validation store
import { logger } from '$lib/utils/logger';
import { validateConfig } from '$lib/utils/validation';
import type { Controller, ErrorDetails } from './types';
import { CfgType } from './types';
import { createErrorDetails } from './utils.svelte';

// Create validation store
export function createValidationStore() {
  // Private reactive state
  let _validationError = $state<string | null>(null);
  let _validationErrorDetails = $state<ErrorDetails | null>(null);
  
  // Validate configuration
  function validateConfiguration(config: unknown): boolean {
    try {
      validateConfig(config as Controller, CfgType.CONTROLLER);
      _validationError = null;
      _validationErrorDetails = null;
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Configuration validation failed:', errorMessage);
      
      _validationError = errorMessage;
      _validationErrorDetails = createErrorDetails(error, 'validation');
      
      return false;
    }
  }
  
  // Clear validation errors
  function clearErrors() {
    _validationError = null;
    _validationErrorDetails = null;
  }
  
  // Return public API
  return {
    // Readonly state exports
    validationError: () => _validationError,
    validationErrorDetails: () => _validationErrorDetails,
    
    // Methods
    validateConfiguration,
    clearErrors
  };
}

// Create and export validation store instance
export const validation = createValidationStore();

logger.debug('Controller validation store created');
