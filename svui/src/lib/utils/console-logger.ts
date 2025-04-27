import { console } from '../stores/console';
import type { MessageType } from '../types/console.types';

/**
 * Utility functions for logging messages to the console
 */
export const consoleLogger = {
  /**
   * Log an info message to the console
   */
  info(message: string): void {
    console.log('info', message);
  },

  /**
   * Log a success message to the console
   */
  success(message: string): void {
    console.log('success', message);
  },

  /**
   * Log a warning message to the console
   */
  warn(message: string): void {
    console.log('warning', message);
  },

  /**
   * Log an error message to the console
   */
  error(message: string): void {
    console.log('error', message);
  },

  /**
   * Log a message with a specific type to the console
   */
  log(type: MessageType, message: string): void {
    console.log(type, message);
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