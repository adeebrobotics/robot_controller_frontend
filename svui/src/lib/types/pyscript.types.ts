/**
 * PyScript Type Definitions
 * Type-safe contracts for Python-JavaScript-Svelte communication
 */

// ============================================================================
// Window API Extension
// ============================================================================

/**
 * Python API exposed on window.pyscript
 * These functions are called directly from JavaScript/Svelte
 */
export interface PyScriptAPI {
  /** Start script execution */
  start(): boolean;
  
  /** Stop script execution */
  stop(): boolean;
  
  /** Reset PyScript state */
  reset(): void;
  
  /** Get current PyScript status */
  getStatus(): PyScriptStatus;
  
  /** Check if script is currently running */
  isRunning(): boolean;
  
  /** Set the script code */
  setScript(code: string): void;
  
  /** Get the current script code */
  getScript(): string;
}

// ============================================================================
// Status Types
// ============================================================================

/**
 * PyScript execution status
 */
export interface PyScriptStatus {
  /** Whether a script is currently executing */
  isRunning: boolean;
  
  /** Stop flag state */
  stopFlag: boolean;
  
  /** Whether a script is loaded */
  hasScript: boolean;
  
  /** Timestamp of status */
  timestamp: number;
}

// ============================================================================
// Event Types
// ============================================================================

/**
 * Event fired when PyScript is ready
 */
export interface PyScriptReadyEvent extends CustomEvent<void> {
  type: 'pyscript:ready';
}

/**
 * Event fired when script execution starts
 */
export interface PyScriptStartedEvent extends CustomEvent<{
  timestamp: number;
  source?: string;
}> {
  type: 'pyscript:started';
}

/**
 * Event fired when script execution stops
 */
export interface PyScriptStoppedEvent extends CustomEvent<{
  timestamp: number;
  source?: string;
}> {
  type: 'pyscript:stopped';
}

/**
 * Event fired when script execution completes
 */
export interface PyScriptCompletedEvent extends CustomEvent<{
  timestamp: number;
}> {
  type: 'pyscript:completed';
}

/**
 * Event fired for script output
 */
export interface PyScriptOutputEvent extends CustomEvent<{
  content: string;
  level: 'info' | 'error' | 'warning' | 'debug';
  timestamp: number;
}> {
  type: 'pyscript:output';
}

/**
 * Event fired when an error occurs
 */
export interface PyScriptErrorEvent extends CustomEvent<{
  error: string;
  stack?: string;
  timestamp: number;
}> {
  type: 'pyscript:error';
}

/**
 * Event fired when status changes
 */
export interface PyScriptStatusEvent extends CustomEvent<PyScriptStatus> {
  type: 'pyscript:status-changed';
}

/**
 * Union of all PyScript event types
 */
export type PyScriptEvent =
  | PyScriptReadyEvent
  | PyScriptStartedEvent
  | PyScriptStoppedEvent
  | PyScriptCompletedEvent
  | PyScriptOutputEvent
  | PyScriptErrorEvent
  | PyScriptStatusEvent;

/**
 * Map of event names to their event types
 */
export interface PyScriptEventMap {
  'pyscript:ready': PyScriptReadyEvent;
  'pyscript:started': PyScriptStartedEvent;
  'pyscript:stopped': PyScriptStoppedEvent;
  'pyscript:completed': PyScriptCompletedEvent;
  'pyscript:output': PyScriptOutputEvent;
  'pyscript:error': PyScriptErrorEvent;
  'pyscript:status-changed': PyScriptStatusEvent;
}

// ============================================================================
// Window Extension
// ============================================================================

declare global {
  interface Window {
    /** PyScript API - available after pyscript:ready event */
    pyscript?: PyScriptAPI;
  }
  
  interface WindowEventMap extends PyScriptEventMap {}
}

// ============================================================================
// Service Types
// ============================================================================

/**
 * Callback function for PyScript events
 */
export type PyScriptEventCallback<K extends keyof PyScriptEventMap> = (
  event: PyScriptEventMap[K]
) => void;

/**
 * Unsubscribe function returned by event listeners
 */
export type UnsubscribeFunction = () => void;
