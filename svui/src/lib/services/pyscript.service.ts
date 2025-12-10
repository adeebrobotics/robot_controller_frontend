/**
 * PyScript Service - Event-Driven Communication Layer
 * 
 * This service provides:
 * - Direct API calls to Python (window.pyscript.*)
 * - Event-driven updates via CustomEvents
 * - Type-safe event subscriptions
 * - No polling, pure reactive architecture
 */

import { logger } from '$lib/utils/logger';
import type {
  PyScriptStatus,
  PyScriptEventMap,
  PyScriptEventCallback,
  UnsubscribeFunction
} from '$lib/types/pyscript.types';

class PyScriptService {
  private isReady = false;
  private eventListeners = new Map<string, Set<(event: Event) => void>>();

  /**
   * Initialize the PyScript service
   * Should be called once when the application loads
   */
  init(): void {
    if (this.isReady) {
      logger.warn('[PyScriptService] Already initialized');
      return;
    }

    // Listen for ready event
    this.on('pyscript:ready', () => {
      this.isReady = true;
      logger.info('[PyScriptService] PyScript is ready');
    });

    logger.info('[PyScriptService] Service initialized, waiting for PyScript...');
  }

  // ==========================================================================
  // Direct API Calls (Synchronous)
  // ==========================================================================

  /**
   * Start script execution by clicking the run button
   * @returns true if started successfully, false otherwise
   */
  start(): boolean {
    if (!this.checkReady()) return false;
    
    try {
      // Find and click the run button
      const runButton = document.querySelector('.mpy-editor-run-button') as HTMLButtonElement;
      if (!runButton) {
        logger.error('[PyScriptService] Run button not found');
        return false;
      }
      
      // Check if already running
      if (runButton.classList.contains('running')) {
        logger.warn('[PyScriptService] Script already running');
        return false;
      }
      
      // Click button to start
      runButton.click();
      
      // Signal Python side
      window.pyscript!.start();
      
      return true;
    } catch (error) {
      logger.error('[PyScriptService] Error calling start:', error);
      return false;
    }
  }

  /**
   * Stop script execution by clicking the run button
   * @returns true if stopped successfully, false otherwise
   */
  stop(): boolean {
    if (!this.checkReady()) return false;
    
    try {
      // Find and click the run button
      const runButton = document.querySelector('.mpy-editor-run-button') as HTMLButtonElement;
      if (!runButton) {
        logger.error('[PyScriptService] Run button not found');
        return false;
      }
      
      // Check if actually running
      if (!runButton.classList.contains('running')) {
        logger.warn('[PyScriptService] Script not running');
        return false;
      }
      
      // Click button to stop (will show confirmation dialog)
      runButton.click();
      
      // Signal Python side
      window.pyscript!.stop();
      
      return true;
    } catch (error) {
      logger.error('[PyScriptService] Error calling stop:', error);
      return false;
    }
  }

  /**
   * Reset PyScript state
   */
  reset(): void {
    if (!this.checkReady()) return;
    
    try {
      window.pyscript!.reset();
      logger.info('[PyScriptService] State reset');
    } catch (error) {
      logger.error('[PyScriptService] Error calling reset:', error);
    }
  }

  /**
   * Get current PyScript status
   * @returns PyScriptStatus object or null if not ready
   */
  getStatus(): PyScriptStatus | null {
    if (!this.checkReady()) return null;
    
    try {
      return window.pyscript!.getStatus();
    } catch (error) {
      logger.error('[PyScriptService] Error getting status:', error);
      return null;
    }
  }

  /**
   * Check if script is currently running
   * @returns true if running, false otherwise
   */
  isRunning(): boolean {
    if (!this.checkReady()) return false;
    
    try {
      return window.pyscript!.isRunning();
    } catch (error) {
      logger.error('[PyScriptService] Error checking running state:', error);
      return false;
    }
  }

  /**
   * Set the script code
   * @param code Python code to set
   */
  setScript(code: string): void {
    if (!this.checkReady()) return;
    
    try {
      window.pyscript!.setScript(code);
    } catch (error) {
      logger.error('[PyScriptService] Error setting script:', error);
    }
  }

  /**
   * Get the current script code
   * @returns Current script code or empty string
   */
  getScript(): string {
    if (!this.checkReady()) return '';
    
    try {
      return window.pyscript!.getScript();
    } catch (error) {
      logger.error('[PyScriptService] Error getting script:', error);
      return '';
    }
  }

  // ==========================================================================
  // Event Subscriptions (Reactive)
  // ==========================================================================

  /**
   * Subscribe to a PyScript event
   * 
   * @param eventName Name of the event to listen for
   * @param callback Function to call when event fires
   * @returns Unsubscribe function
   * 
   * @example
   * const unsubscribe = pyscriptService.on('pyscript:started', (event) => {
   *   console.log('Script started at', event.detail.timestamp);
   * });
   * // Later: unsubscribe();
   */
  on<K extends keyof PyScriptEventMap>(
    eventName: K,
    callback: PyScriptEventCallback<K>
  ): UnsubscribeFunction {
    // Create wrapper that handles type casting
    const wrappedCallback = (event: Event) => {
      callback(event as PyScriptEventMap[K]);
    };

    // Add to our tracking
    if (!this.eventListeners.has(eventName)) {
      this.eventListeners.set(eventName, new Set());
    }
    this.eventListeners.get(eventName)!.add(wrappedCallback);

    // Add to window
    window.addEventListener(eventName, wrappedCallback);

    // Return unsubscribe function
    return () => {
      window.removeEventListener(eventName, wrappedCallback);
      this.eventListeners.get(eventName)?.delete(wrappedCallback);
      
      // Clean up empty sets
      if (this.eventListeners.get(eventName)?.size === 0) {
        this.eventListeners.delete(eventName);
      }
    };
  }

  /**
   * Subscribe to multiple events at once
   * 
   * @param subscriptions Object mapping event names to callbacks
   * @returns Single unsubscribe function that removes all subscriptions
   * 
   * @example
   * const unsubscribe = pyscriptService.onAll({
   *   'pyscript:started': (e) => console.log('started'),
   *   'pyscript:stopped': (e) => console.log('stopped'),
   * });
   */
  onAll(
    subscriptions: {
      [K in keyof PyScriptEventMap]?: PyScriptEventCallback<K>;
    }
  ): UnsubscribeFunction {
    const unsubscribers: UnsubscribeFunction[] = [];

    for (const [eventName, callback] of Object.entries(subscriptions)) {
      if (callback) {
        unsubscribers.push(
          this.on(eventName as keyof PyScriptEventMap, callback as any)
        );
      }
    }

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }

  // ==========================================================================
  // Helper Methods
  // ==========================================================================

  /**
   * Check if PyScript is ready
   * @returns true if ready, false otherwise
   */
  private checkReady(): boolean {
    if (!this.isReady || !window.pyscript) {
      logger.warn('[PyScriptService] PyScript not ready yet');
      return false;
    }
    return true;
  }

  /**
   * Wait for PyScript to be ready
   * @param timeout Maximum time to wait in milliseconds (default: 10000)
   * @returns Promise that resolves when ready or rejects on timeout
   */
  waitForReady(timeout = 10000): Promise<void> {
    if (this.isReady && window.pyscript) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        unsubscribe();
        reject(new Error('PyScript ready timeout'));
      }, timeout);

      const unsubscribe = this.on('pyscript:ready', () => {
        clearTimeout(timeoutId);
        unsubscribe();
        resolve();
      });
    });
  }

  /**
   * Check if PyScript is ready (synchronous)
   * @returns true if ready, false otherwise
   */
  get ready(): boolean {
    return this.isReady && !!window.pyscript;
  }

  /**
   * Cleanup and destroy the service
   */
  destroy(): void {
    // Remove all event listeners
    for (const [eventName, listeners] of this.eventListeners.entries()) {
      for (const listener of listeners) {
        window.removeEventListener(eventName, listener);
      }
    }
    
    this.eventListeners.clear();
    this.isReady = false;
    
    logger.info('[PyScriptService] Service destroyed');
  }
}

// Create and export singleton instance
export const pyscriptService = new PyScriptService();

// Export types for convenience
export type {
  PyScriptAPI,
  PyScriptStatus,
  PyScriptEventMap,
  PyScriptEventCallback,
  UnsubscribeFunction
} from '$lib/types/pyscript.types';
