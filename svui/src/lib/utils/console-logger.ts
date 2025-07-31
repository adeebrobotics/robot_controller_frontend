import { console } from '../stores/console.svelte';
import type { MessageType, MessageSource } from '../types/console.types';

/**
 * Utility functions for logging messages to the console
 */
export const consoleLogger = {
  /**
   * Log an info message to the console
   */
  info(message: string, source: MessageSource = 'system'): void {
    console.log('info', message, source);
  },

  /**
   * Log a success message to the console
   */
  success(message: string, source: MessageSource = 'system'): void {
    console.log('success', message, source);
  },

  /**
   * Log a warning message to the console
   */
  warn(message: string, source: MessageSource = 'system'): void {
    console.log('warning', message, source);
  },

  /**
   * Log an error message to the console
   */
  error(message: string, source: MessageSource = 'system'): void {
    console.log('error', message, source);
  },

  /**
   * Log a message with a specific type to the console
   */
  log(type: MessageType, message: string, source: MessageSource = 'system'): void {
    console.log(type, message, source);
  },

  /**
   * Clear the console
   */
  clear(): void {
    console.clear();
  }
};

// Export individual functions for convenience
export const { info, success, warn, error, log, clear } = consoleLogger; 