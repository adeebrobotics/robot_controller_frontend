// PyScript Plugin for stop_flag, console.log, and parent messaging
// Reference: https://docs.pyscript.net/2025.11.2/user-guide/plugins/

// NOTE: This file runs inside the browser. Keep types minimal.

declare global {
  interface Window {
    hooks?: any;
    stop_flag?: boolean;
    pyscriptStart?: () => boolean;
    pyscriptStop?: () => boolean;
    getPyScriptStatus?: () => any;
    setPyScriptFlag?: (name: string, value: boolean) => boolean;
  }
}

// Utility to wait for window.hooks to appear
const waitForHooks = async (timeoutMs = 10000): Promise<any | null> => {
  const deadline = Date.now() + timeoutMs;
  while (typeof window.hooks === 'undefined') {
    if (Date.now() > deadline) {
      console.warn('[Plugin] Timed out waiting for PyScript hooks');
      return null;
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  return window.hooks;
};

(async () => {
  const hooks = await waitForHooks();
  if (!hooks) {
    console.warn('[Plugin] hooks not available - plugin disabled');
    return;
  }

  // ==========================================================================
  // MAIN THREAD HOOKS
  // ==========================================================================

  // Store references to PyScript elements
  let clientScriptElement: HTMLElement | null = null;

  // Initialize stop_flag on the main thread when PyScript is ready
  hooks.main.onReady.add((wrap: any, element: Element) => {
    console.log('[Plugin] Main thread ready - initializing stop_flag');
    window.stop_flag = true;

    // Store reference to the client script element for programmatic control
    clientScriptElement = document.querySelector('#arc-client-script') as HTMLElement | null || 
                          document.querySelector('#client-script') as HTMLElement | null;

    // Add global functions for programmatic control
    window.pyscriptStart = () => {
      console.log('[Plugin] Starting PyScript execution programmatically');
      // Re-query in case element wasn't ready during onReady
      if (!clientScriptElement) {
        clientScriptElement = document.querySelector('#arc-client-script') as HTMLElement | null || 
                              document.querySelector('#client-script') as HTMLElement | null;
      }

      if (clientScriptElement && (clientScriptElement as any).process) {
        window.stop_flag = false;
        (clientScriptElement as any).process((clientScriptElement as any).code, true);

        // Broadcast start event
        window.postMessage({
          type: 'pyscript-started',
          timestamp: Date.now(),
          source: 'programmatic'
        }, '*');
        return true;
      } else {
        console.error('[Plugin] Client script element not found');
        return false;
      }
    };

    window.pyscriptStop = () => {
      console.log('[Plugin] Stopping PyScript execution programmatically');
      window.stop_flag = true;

      // Broadcast stop event
      window.postMessage({
        type: 'pyscript-stopped',
        timestamp: Date.now(),
        source: 'programmatic'
      }, '*');

      return true;
    };

    // Helper function to get PyScript status
    window.getPyScriptStatus = () => {
      return {
        stop_flag: !!window.stop_flag,
        has_client_script: !!clientScriptElement,
        timestamp: Date.now()
      };
    };

    // Helper function to set PyScript flags
    window.setPyScriptFlag = (name: string, value: boolean) => {
      console.log(`[Plugin] Setting ${name} = ${value}`);
      if (name === 'stop_flag') {
        window.stop_flag = value;

        // Broadcast status change
        window.postMessage({
          type: 'pyscript-status',
          stop_flag: value,
          timestamp: Date.now()
        }, '*');

        return true;
      }
      return false;
    };

    console.log('[Plugin] Programmatic control functions registered');
  });

  // ==========================================================================
  // WORKER HOOKS
  // ==========================================================================

  // Set up worker when ready
  hooks.worker.onReady.add((wrap: any, xworker: any) => {
    console.log('[Plugin] Worker ready - setting up environment');
  });

  // Note: codeBeforeRun hooks are not supported for Micropython/mpy-editor
  // Code injection should be done in the Python files themselves

  console.log('[Plugin] PyScript plugin loaded successfully');
})();

export {};
