// API pipeline store for centralized request logging and global waiting state
import { logger } from '$lib/utils/logger';
import type { HttpMethod, ApiError } from '$lib/api/types';

// API Log Entry interface
export interface ApiLogEntry {
  id: string;
  method: HttpMethod;
  endpoint: string;
  requestData?: unknown;
  responseData?: unknown;
  success: boolean;
  status?: number;
  error?: ApiError;
  startTime: number;
  endTime?: number;
  duration?: number;
}

// API store state interface
interface ApiStoreState {
  pendingCount: number;
  log: ApiLogEntry[];
  waitClearVersion: number;
  activeReqAndWaitEndpoints: Set<string>;
}

const MAX_LOG_ENTRIES = 1000;

export function createApiStore() {
  // Private reactive state
  let state = $state<ApiStoreState>({
    pendingCount: 0,
    log: [],
    waitClearVersion: 0,
    activeReqAndWaitEndpoints: new Set<string>()
  });

  // Derived state
  const isWaiting = $derived(state.pendingCount > 0);

  // Private helper to generate unique request IDs
  function generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Private helper to add entry to log with ring buffer behavior
  function addToLog(entry: ApiLogEntry) {
    const newLog = [...state.log];
    
    // Add new entry
    newLog.push(entry);
    
    // Keep only the last MAX_LOG_ENTRIES (ring buffer)
    if (newLog.length > MAX_LOG_ENTRIES) {
      newLog.splice(0, newLog.length - MAX_LOG_ENTRIES);
    }
    
    state.log = newLog;
  }

  // Begin a new API request
  function beginRequest(method: HttpMethod, endpoint: string, requestData?: unknown): string {
    const requestId = generateRequestId();
    const entry: ApiLogEntry = {
      id: requestId,
      method,
      endpoint,
      requestData,
      success: false,
      startTime: Date.now()
    };

    // Increment pending count
    state.pendingCount++;
    
    // Add to log
    addToLog(entry);
    
    logger.debug('API Request started', { 
      requestId, 
      method, 
      endpoint, 
      pendingCount: state.pendingCount 
    });

    return requestId;
  }

  // Finish a successful API request
  function finishRequest(requestId: string, options: { status?: number; responseData?: unknown } = {}) {
    const entry = state.log.find(e => e.id === requestId);
    if (!entry) {
      logger.warn('API finish request: entry not found', { requestId });
      return;
    }

    // Update entry
    const endTime = Date.now();
    entry.endTime = endTime;
    entry.duration = endTime - entry.startTime;
    entry.success = true;
    entry.status = options.status;
    entry.responseData = options.responseData;

    // Decrement pending count
    state.pendingCount = Math.max(0, state.pendingCount - 1);

    // Trigger reactivity by creating new log array
    state.log = [...state.log];

    logger.debug('API Request finished', { 
      requestId, 
      duration: entry.duration, 
      pendingCount: state.pendingCount 
    });
  }

  // Fail an API request
  function failRequest(requestId: string, options: { error: ApiError; status?: number } = { error: { code: 'UNKNOWN', message: 'Unknown error' } }) {
    const entry = state.log.find(e => e.id === requestId);
    if (!entry) {
      logger.warn('API fail request: entry not found', { requestId });
      return;
    }

    // Update entry
    const endTime = Date.now();
    entry.endTime = endTime;
    entry.duration = endTime - entry.startTime;
    entry.success = false;
    entry.status = options.status;
    entry.error = options.error;

    // Decrement pending count
    state.pendingCount = Math.max(0, state.pendingCount - 1);

    // Trigger reactivity by creating new log array
    state.log = [...state.log];

    logger.debug('API Request failed', { 
      requestId, 
      error: options.error, 
      duration: entry.duration, 
      pendingCount: state.pendingCount 
    });
  }

  // Clear the log
  function clearLog() {
    state.log = [];
    logger.debug('API log cleared');
  }

  // Clear waiting (increment version to signal polling loops to cancel)
  function clearWaiting() {
    state.waitClearVersion++;
    state.pendingCount = 0; // Force clear pending count
    state.activeReqAndWaitEndpoints.clear(); // Clear all active reqAndWait operations
    logger.debug('API waiting cleared', { waitClearVersion: state.waitClearVersion });
  }

  // Check if a reqAndWait operation is already active for an endpoint
  function isReqAndWaitActive(endpoint: string): boolean {
    return state.activeReqAndWaitEndpoints.has(endpoint);
  }

  // Start a reqAndWait operation (returns false if already active)
  function startReqAndWait(endpoint: string): boolean {
    if (state.activeReqAndWaitEndpoints.has(endpoint)) {
      logger.warn('reqAndWait already active for endpoint', { endpoint });
      return false;
    }
    
    state.activeReqAndWaitEndpoints.add(endpoint);
    // Trigger reactivity
    state.activeReqAndWaitEndpoints = new Set(state.activeReqAndWaitEndpoints);
    logger.debug('Started reqAndWait operation', { endpoint, activeCount: state.activeReqAndWaitEndpoints.size });
    return true;
  }

  // Finish a reqAndWait operation
  function finishReqAndWait(endpoint: string): void {
    state.activeReqAndWaitEndpoints.delete(endpoint);
    // Trigger reactivity
    state.activeReqAndWaitEndpoints = new Set(state.activeReqAndWaitEndpoints);
    logger.debug('Finished reqAndWait operation', { endpoint, activeCount: state.activeReqAndWaitEndpoints.size });
  }

  // Public API
  return {
    // Readonly state
    get state() { return state; },
    get isWaiting() { return isWaiting; },
    get log() { return state.log; },
    get pendingCount() { return state.pendingCount; },
    get waitClearVersion() { return state.waitClearVersion; },
    get activeReqAndWaitEndpoints() { return state.activeReqAndWaitEndpoints; },

    // Methods
    beginRequest,
    finishRequest,
    failRequest,
    clearLog,
    clearWaiting,
    isReqAndWaitActive,
    startReqAndWait,
    finishReqAndWait
  };
}

// Export singleton instance
export const apiStore = createApiStore();
