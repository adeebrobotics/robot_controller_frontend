import type { SyslogMessage, MessageType, MessageSource } from '../types/syslog.types';
import { nanoid } from 'nanoid';
import { writable, derived, get } from 'svelte/store';

/**
 * Maximum number of messages to keep in the system log
 */
const MAX_MESSAGES = 1000;

/**
 * Create and return a syslog message store
 */
function createSyslogStore() {
  // Private message store
  const messagesStore = writable<SyslogMessage[]>([]);
  
  /**
   * Generate a quick hash from a message object
   * This creates a deterministic ID based on message content
   */
  function generateMessageHash(msg: SyslogMessage): string {
    // Create a string from the message properties
    const str = `${msg.type}:${msg.source}:${msg.message}:${msg.time?.getTime() || Date.now()}`;
    
    // Simple hash function
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    
    // Convert to hex string and ensure positive
    return 'msg-' + Math.abs(hash).toString(16);
  }

  /**
   * Add a new message to the system log
   */
  function addMessage(message: SyslogMessage) {
    // Add ID for UI tracking if not present
    const messageWithId = {
      ...message,
      id: message.id || generateMessageHash(message)
    };
    
    // Add new message to the beginning of the array and trim if needed
    messagesStore.update(messages => {
      const newMessages = [messageWithId, ...messages];
      return newMessages.length > MAX_MESSAGES ? 
        newMessages.slice(0, MAX_MESSAGES) : 
        newMessages;
    });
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
   * Clear all system log messages
   */
  function clear() {
    messagesStore.set([]);
  }
  
  /**
   * Initialize the system log with welcome messages
   */
  function initialize() {
    const now = new Date();
    // Add welcome messages in reverse order (oldest first)
    messagesStore.set([
      { type: 'info', time: now, message: 'System initialized', source: 'system' },
      { type: 'info', time: now, message: 'System log ready', source: 'system' }
    ]);
  }
  
  // Create a derived store for readonly access
  const messages = derived(messagesStore, $messages => $messages);
  
  // Return public API
  return {
    // Expose messages as a readable store
    messages,
    
    // Methods
    addMessage,
    log,
    clear,
    initialize
  };
}

// Create singleton instance
const syslog = createSyslogStore();

// Initialize with welcome messages
syslog.initialize();

// Export the singleton instance
export { syslog };
