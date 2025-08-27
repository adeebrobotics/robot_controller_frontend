import { syslog } from '../services/syslog.service';
import type { MessageSource } from '../types/syslog.types';

/**
 * Utility functions for logging messages to the syslog service
 */
export const syslogLogger = {
  /**
   * Log an info message
   * @param message The message to log
   * @param source The source of the message
   */
  info: (message: string, source: MessageSource = 'system') => {
    syslog.log('info', message, source);
  },

  /**
   * Log a warning message
   * @param message The message to log
   * @param source The source of the message
   */
  warning: (message: string, source: MessageSource = 'system') => {
    syslog.log('warning', message, source);
  },

  /**
   * Log an error message
   * @param message The message to log
   * @param source The source of the message
   */
  error: (message: string, source: MessageSource = 'system') => {
    syslog.log('error', message, source);
  },

  /**
   * Log a success message
   * @param message The message to log
   * @param source The source of the message
   */
  success: (message: string, source: MessageSource = 'system') => {
    syslog.log('success', message, source);
  },

  /**
   * Clear all messages
   */
  clear: () => {
    syslog.clear();
  }
};
