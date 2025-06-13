import { writable } from 'svelte/store';
import type { ConsoleMessage, MessageType, MessageSource } from '../types/console.types';
import { logger } from '$lib/utils/logger';

/**
 * Maximum number of messages to keep in the console log
 */
const MAX_MESSAGES = 1000;

/**
 * Create and return a console message store
 */
function createConsoleStore() {
  // Initialize empty message array
  const { subscribe, set, update } = writable<ConsoleMessage[]>([]);

  return {
    subscribe,
    
    /**
     * Add a new message to the console
     */
    addMessage(message: ConsoleMessage) {
      update(messages => {
        // Add new message to the beginning of the array
        const newMessages = [message, ...messages];
        
        // Trim the array if it exceeds the maximum size
        if (newMessages.length > MAX_MESSAGES) {
          return newMessages.slice(0, MAX_MESSAGES);
        }
        
        return newMessages;
      });
      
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
    },
    
    /**
     * Helper method to quickly add a message with type and auto timestamp
     */
    log(type: MessageType, message: string, source: MessageSource = 'system') {
      this.addMessage({
        type,
        message,
        time: new Date(),
        source
      });
    },
    
    /**
     * Clear all console messages
     */
    clear() {
      set([]);
      logger.debug('Console messages cleared');
    },
    
    /**
     * Get the current number of messages
     */
    getCount() {
      let count = 0;
      subscribe(messages => {
        count = messages.length;
      })();
      return count;
    },
    
    /**
     * Initialize console with starter messages
     */
    initialize() {
      const now = new Date();
      // Add welcome messages in reverse order (oldest first)
      set([
        { type: 'info', time: now, message: 'System initialized', source: 'system' },
        { type: 'info', time: now, message: 'Console ready', source: 'system' }
      ]);
      logger.info('Console initialized');
    }
  };
}

// Export singleton instance
export const console = createConsoleStore();

// Initialize console with starter messages
console.initialize(); 