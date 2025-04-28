/**
 * Types for the console message store
 */

export interface ConsoleMessage {
  type: string;      // e.g., 'info', 'error', 'warning', 'success', 'command'
  time: Date;        // timestamp of the message
  message: string;   // the message content
  source?: string;   // source of the message (e.g., 'api', 'pyscript', '3dsim')
}

// Message types for type safety
export type MessageType = 'info' | 'error' | 'warning' | 'success' | 'command';

// Message sources for type safety
export type MessageSource = 'api' | 'pyscript' | '3dsim' | 'system' | 'user' | 'controller'; 