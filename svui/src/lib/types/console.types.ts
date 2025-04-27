/**
 * Types for the console message store
 */

export interface ConsoleMessage {
  type: string;    // e.g., 'info', 'error', 'warning', 'success', 'command'
  time: Date;      // timestamp of the message
  message: string; // the message content
}

// Message types for type safety
export type MessageType = 'info' | 'error' | 'warning' | 'success' | 'command'; 