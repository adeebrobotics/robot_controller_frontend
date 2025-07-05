import type { ConsoleMessage, MessageType, MessageSource } from '../types/console.types';
import { logger } from '$lib/utils/logger';

/**
 * Maximum number of messages to keep in the console log
 */
const MAX_MESSAGES = 1000;

/**
 * Create and return a console message store
 */
export function createConsoleStore() {
  // Private reactive state using Svelte 5 runes
  let _messages = $state<ConsoleMessage[]>([]);
  
  /**
   * Add a new message to the console
   */
  function addMessage(message: ConsoleMessage) {
    // Add new message to the beginning of the array
    _messages = [message, ..._messages];
    
    // Trim the array if it exceeds the maximum size
    if (_messages.length > MAX_MESSAGES) {
      _messages = _messages.slice(0, MAX_MESSAGES);
    }
    
    // Also log to application logger
    switch (message.type) {
      case 'error':
        logger.error(`[${message.source || 'unknown'}] ${message.message}`);
        break;
      case 'warning':
        logger.warn(`[${message.source || 'unknown'}] ${message.message}`);
        break;
      case 'info':
        logger.info(`[${message.source || 'unknown'}] ${message.message}`);
        break;
      default:
        logger.debug(`[${message.source || 'unknown'}] ${message.message}`);
    }
  }
  
  /**
   * Helper method to quickly add a message with type and auto timestamp
   */
  function log(type: MessageType, message: string, source: MessageSource = 'system') {
    addMessage({
      type,
      message,
      time: new Date(),
      source
    });
  }
  
  /**
   * Clear all console messages
   */
  function clear() {
    _messages = [];
    logger.debug('Console messages cleared');
  }
  
  /**
   * Initialize console with starter messages
   */
  function initialize() {
    const now = new Date();
    // Add welcome messages in reverse order (oldest first)
    _messages = [
      { type: 'info', time: now, message: 'System initialized', source: 'system' },
      { type: 'info', time: now, message: 'Console ready', source: 'system' }
    ];
    logger.info('Console initialized');
  }
  
  // Return public API with the same interface as before
  return {
    // Expose messages as a getter function to maintain reactivity
    messages: () => _messages,
    
    // Methods
    addMessage,
    log,
    clear,
    
    // Get the current number of messages
    getCount: () => _messages.length,
    
    // Initialize console
    initialize,
  };
}

// Export singleton instance
export const console = createConsoleStore();

// Initialize console with starter messages
console.initialize();
