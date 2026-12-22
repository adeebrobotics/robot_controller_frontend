/**
 * Pyodide Worker Service
 * Manages a Web Worker running Pyodide and provides an async API for running Python code
 */

interface WorkerMessage {
  id: number;
  python: string;
  context?: Record<string, any>;
  files?: Array<{ url: string; path: string }>;
  persistent?: boolean;
}

interface WorkerResponse {
  id?: number;
  type?: 'stdout' | 'stderr';
  content?: string;
  result?: any;
  error?: string;
}

type OutputCallback = (type: 'stdout' | 'stderr', content: string) => void;

class PyodideWorkerService {
  private worker: Worker | null = null;
  private lastId = 0;
  private outputCallback: OutputCallback | null = null;
  private outputSubscribers = new Set<OutputCallback>();
  
  /**
   * Initialize the worker (lazy initialization)
   */
  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker('/pyodide-worker.mjs', { type: 'module' });
      
      // Listen for stdout/stderr messages
      this.worker.addEventListener('message', (event: MessageEvent<WorkerResponse>) => {
        if (event.data.type === 'stdout' || event.data.type === 'stderr') {
          if (event.data.content) {
            this.outputCallback?.(event.data.type, event.data.content);
            this.outputSubscribers.forEach((callback) => callback(event.data.type!, event.data.content!));
          }
        }
      });
    }
    return this.worker;
  }
  
  /**
   * Set callback for stdout/stderr output
   */
  setOutputCallback(callback: OutputCallback | null): void {
    this.outputCallback = callback;
  }

  subscribeOutput(callback: OutputCallback): () => void {
    this.outputSubscribers.add(callback);
    return () => this.outputSubscribers.delete(callback);
  }
  
  /**
   * Generate a unique ID for each request
   */
  private getId(): number {
    return ++this.lastId;
  }
  
  /**
   * Send a message to the worker and wait for a response with the same ID
   */
  private requestResponse(msg: Omit<WorkerMessage, 'id'>): Promise<Omit<WorkerResponse, 'id'>> {
    const worker = this.ensureWorker();
    const id = this.getId();
    
    return new Promise((resolve) => {
      function listener(event: MessageEvent<WorkerResponse>) {
        if (event.data?.id !== id) {
          return; // Not our response
        }
        
        // Remove this listener since we got our response
        worker.removeEventListener('message', listener);
        
        // Extract everything except the id
        const { id: _, ...rest } = event.data;
        resolve(rest);
      }
      
      worker.addEventListener('message', listener);
      worker.postMessage({ id, ...msg });
    });
  }
  
  /**
   * Run Python code asynchronously in the worker
   * @param python - Python code to execute
   * @param context - JavaScript objects to make available in Python scope
   * @param files - Array of files to load into Pyodide filesystem [{url: '/static/file.py', path: 'module.py'}]
   * @returns Promise resolving to { result, error }
   */
  async asyncRun(
    python: string, 
    context?: Record<string, any>,
    files?: Array<{ url: string; path: string }>,
    persistent = false
  ): Promise<{ result?: any; error?: string }> {
    return this.requestResponse({ python, context, files, persistent });
  }
  
  /**
   * Terminate the current worker (useful for stopping long-running code)
   * A new worker will be created on the next asyncRun call
   */
  terminate(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
  
  /**
   * Check if the worker is currently running
   */
  isRunning(): boolean {
    return this.worker !== null;
  }
}

// Export singleton instance
export const pyodideWorkerService = new PyodideWorkerService();
