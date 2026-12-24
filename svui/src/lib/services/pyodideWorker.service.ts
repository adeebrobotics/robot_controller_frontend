/**
 * Pyodide Worker Service
 * Manages a Web Worker running Pyodide and provides an async API for running Python code
 */

interface WorkerMessage {
  id: number;
  python: string;
  context?: Record<string, any>;
  files?: Array<{ url?: string; path: string; content?: string }>;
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
  private pendingRequests = new Map<number, {
    worker: Worker;
    listener: (event: MessageEvent<WorkerResponse>) => void;
    reject: (error: Error) => void;
  }>();
  private outputCallback: OutputCallback | null = null;
  private outputSubscribers = new Set<OutputCallback>();
  
  /**
   * Initialize the worker (lazy initialization)
   */
  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker('/pyodide-worker.mjs', { type: 'module' });
      const worker = this.worker;
      worker.addEventListener('error', (event) => {
        this.rejectWorkerRequests(worker, new Error(event.message || 'Pyodide worker failed to start'));
      });
      worker.addEventListener('messageerror', () => {
        this.rejectWorkerRequests(worker, new Error('Pyodide worker returned an unreadable message'));
      });
      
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

  private rejectWorkerRequests(worker: Worker, error: Error): void {
    for (const [id, pending] of this.pendingRequests) {
      if (pending.worker !== worker) continue;
      worker.removeEventListener('message', pending.listener);
      this.pendingRequests.delete(id);
      pending.reject(error);
    }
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
    const service = this;

    return new Promise((resolve, reject) => {
      function listener(event: MessageEvent<WorkerResponse>) {
        if (event.data?.id !== id) {
          return; // Not our response
        }
        
        // Remove this listener since we got our response
        worker.removeEventListener('message', listener);
        service.pendingRequests.delete(id);
        
        // Extract everything except the id
        const { id: _, ...rest } = event.data;
        resolve(rest);
      }
      
      worker.addEventListener('message', listener);
      this.pendingRequests.set(id, { worker, listener, reject });
      // Svelte $state deeply proxies arrays/objects. Worker messages use
      // structured clone, which cannot clone those proxies, so make plain
      // file records before posting (the contents remain primitive strings).
      const files = msg.files?.map((file) => ({
        path: String(file.path),
        ...(file.url !== undefined ? { url: String(file.url) } : {}),
        ...(file.content !== undefined ? { content: String(file.content) } : {})
      }));
      try {
        worker.postMessage({ id, ...msg, files });
      } catch (error) {
        worker.removeEventListener('message', listener);
        this.pendingRequests.delete(id);
        reject(error instanceof Error ? error : new Error(String(error)));
      }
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
    files?: Array<{ url?: string; path: string; content?: string }>,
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
      this.rejectWorkerRequests(this.worker, new Error('Pyodide worker was terminated before completing the request'));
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
