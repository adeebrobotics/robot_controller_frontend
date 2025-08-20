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
  // For reqAndWait operations
  isReqAndWait?: boolean;
  isWaiting?: boolean;
  getResponses?: Array<{
    timestamp: number;
    responseData?: unknown;
    success: boolean;
    status?: number;
    error?: ApiError;
  }>;
}

// API store state interface
interface ApiStoreState {
  pendingCount: number;
  log: ApiLogEntry[];
  waitClearVersion: number;
  activeReqAndWaitEndpoints: Set<string>;
  activeReqAndWaitEntries: Map<string, string>; // endpoint -> entry id mapping
  // Master timeout mechanism
  masterTimeoutStartTime: number | null;
  masterTimeoutId: number | null;
  isServerDisabled: boolean;
  serverErrorMessage: string | null;
}

const MAX_LOG_ENTRIES = 1000;
const MASTER_TIMEOUT_MS = 35000; // 35 seconds

export function createApiStore() {
  // Private reactive state
  let state = $state<ApiStoreState>({
    pendingCount: 0,
    log: [],
    waitClearVersion: 0,
    activeReqAndWaitEndpoints: new Set<string>(),
    activeReqAndWaitEntries: new Map<string, string>(),
    // Master timeout state
    masterTimeoutStartTime: null,
    masterTimeoutId: null,
    isServerDisabled: false,
    serverErrorMessage: null
  });

  // Derived state
  const isWaiting = $derived(state.pendingCount > 0);
  const isServerAvailable = $derived(!state.isServerDisabled);

  // Private helper to generate unique request IDs
  function generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Master timeout management
  function startMasterTimeout(): void {
    if (state.masterTimeoutStartTime !== null) {
      return; // Already started
    }
    
    state.masterTimeoutStartTime = Date.now();
    state.masterTimeoutId = window.setTimeout(() => {
      logger.error('Master timeout reached - disabling server actions');
      state.isServerDisabled = true;
      state.serverErrorMessage = 'No response from the server, please reset, and refresh this page';
      
      // Clear all pending requests
      state.pendingCount = 0;
      state.activeReqAndWaitEndpoints.clear();
      state.activeReqAndWaitEntries.clear();
      
      // Mark all active entries as failed
      state.log.forEach(entry => {
        if (!entry.endTime) {
          entry.endTime = Date.now();
          entry.duration = entry.endTime - entry.startTime;
          entry.success = false;
          entry.error = {
            code: 'MASTER_TIMEOUT',
            message: 'Master timeout reached - server disabled'
          };
          if (entry.isWaiting) {
            entry.isWaiting = false;
          }
        }
      });
      
      // Trigger reactivity
      state.log = [...state.log];
      
    }, MASTER_TIMEOUT_MS);
    
    logger.debug('Master timeout started', { timeoutMs: MASTER_TIMEOUT_MS });
  }

  function clearMasterTimeout(): void {
    if (state.masterTimeoutId !== null) {
      clearTimeout(state.masterTimeoutId);
      state.masterTimeoutId = null;
    }
    state.masterTimeoutStartTime = null;
    logger.debug('Master timeout cleared');
  }

  function resetServerState(): void {
    clearMasterTimeout();
    state.isServerDisabled = false;
    state.serverErrorMessage = null;
    state.pendingCount = 0;
    state.activeReqAndWaitEndpoints.clear();
    state.activeReqAndWaitEntries.clear();
    logger.debug('Server state reset');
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
    // Check if server is disabled
    if (state.isServerDisabled) {
      logger.warn('Server is disabled - rejecting request', { method, endpoint });
      throw new Error(state.serverErrorMessage || 'Server is disabled');
    }
    
    const requestId = generateRequestId();
    
    // Start master timeout if this is the first request
    if (state.pendingCount === 0 && state.masterTimeoutStartTime === null) {
      startMasterTimeout();
    }
    
    // Check if this is part of an active reqAndWait operation
    const activeReqAndWaitEntryId = state.activeReqAndWaitEntries.get(endpoint);
    
    if (activeReqAndWaitEntryId && method === 'GET') {
      // This is a GET request for an active reqAndWait - don't create new entry
      // Just increment pending count and return the existing entry ID
      state.pendingCount++;
      logger.debug('GET request for active reqAndWait', { 
        requestId, 
        endpoint, 
        activeEntryId: activeReqAndWaitEntryId 
      });
      return activeReqAndWaitEntryId;
    }
    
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
  function finishRequest(requestId: string, options: { status?: number; responseData?: unknown; method?: HttpMethod; endpoint?: string } = {}) {
    const entry = state.log.find(e => e.id === requestId);
    if (!entry) {
      logger.warn('API finish request: entry not found', { requestId });
      return;
    }

    // Check if this is a GET response for a reqAndWait operation
    const isGetForReqAndWait = entry.isReqAndWait && options.method === 'GET';
    
    if (isGetForReqAndWait) {
      // Add GET response to the entry's getResponses array
      if (!entry.getResponses) {
        entry.getResponses = [];
      }
      
      entry.getResponses.push({
        timestamp: Date.now(),
        responseData: options.responseData,
        success: true,
        status: options.status
      });
      
      // Check if the operation is done
      const isDone = options.responseData && 
                    typeof options.responseData === 'object' && 
                    'done' in options.responseData && 
                    (options.responseData as any).done === true;
      
      if (isDone) {
        // Mark the reqAndWait operation as complete
        const endTime = Date.now();
        entry.endTime = endTime;
        entry.duration = endTime - entry.startTime;
        entry.success = true;
        entry.status = options.status;
        entry.responseData = options.responseData;
        entry.isWaiting = false;
      }
    } else {
      // Regular request completion
      const endTime = Date.now();
      entry.endTime = endTime;
      entry.duration = endTime - entry.startTime;
      entry.success = true;
      entry.status = options.status;
      entry.responseData = options.responseData;
    }

    // Decrement pending count
    state.pendingCount = Math.max(0, state.pendingCount - 1);
    
    // Clear master timeout if no more pending requests
    if (state.pendingCount === 0) {
      clearMasterTimeout();
    }

    // Trigger reactivity by creating new log array
    state.log = [...state.log];

    logger.debug('API Request finished', { 
      requestId, 
      isGetForReqAndWait,
      duration: entry.duration, 
      pendingCount: state.pendingCount 
    });
  }

  // Fail an API request
  function failRequest(requestId: string, options: { error: ApiError; status?: number; method?: HttpMethod } = { error: { code: 'UNKNOWN', message: 'Unknown error' } }) {
    const entry = state.log.find(e => e.id === requestId);
    if (!entry) {
      logger.warn('API fail request: entry not found', { requestId });
      return;
    }

    // Check if this is a GET error for a reqAndWait operation
    const isGetForReqAndWait = entry.isReqAndWait && options.method === 'GET';
    
    if (isGetForReqAndWait) {
      // Add GET error to the entry's getResponses array
      if (!entry.getResponses) {
        entry.getResponses = [];
      }
      
      entry.getResponses.push({
        timestamp: Date.now(),
        success: false,
        status: options.status,
        error: options.error
      });
      
      // Mark the entire reqAndWait operation as failed
      const endTime = Date.now();
      entry.endTime = endTime;
      entry.duration = endTime - entry.startTime;
      entry.success = false;
      entry.status = options.status;
      entry.error = options.error;
      entry.isWaiting = false;
    } else {
      // Regular request failure
      const endTime = Date.now();
      entry.endTime = endTime;
      entry.duration = endTime - entry.startTime;
      entry.success = false;
      entry.status = options.status;
      entry.error = options.error;
    }

    // Decrement pending count
    state.pendingCount = Math.max(0, state.pendingCount - 1);
    
    // Clear master timeout if no more pending requests
    if (state.pendingCount === 0) {
      clearMasterTimeout();
    }

    // Trigger reactivity by creating new log array
    state.log = [...state.log];

    logger.debug('API Request failed', { 
      requestId, 
      isGetForReqAndWait,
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
    state.activeReqAndWaitEntries.clear(); // Clear entry mappings
    
    // Clear master timeout
    clearMasterTimeout();
    
    // Mark all waiting entries as cancelled
    state.log.forEach(entry => {
      if (entry.isWaiting) {
        entry.isWaiting = false;
        entry.success = false;
        entry.endTime = Date.now();
        entry.duration = entry.endTime - entry.startTime;
        entry.error = { code: 'CANCELLED', message: 'Waiting cleared by user' };
      }
    });
    
    // Trigger reactivity
    state.log = [...state.log];
    
    logger.debug('API waiting cleared', { waitClearVersion: state.waitClearVersion });
  }

  // Check if a reqAndWait operation is already active for an endpoint
  function isReqAndWaitActive(endpoint: string): boolean {
    return state.activeReqAndWaitEndpoints.has(endpoint);
  }

  // Start a reqAndWait operation (returns entry ID if successful, null if already active)
  function startReqAndWait(endpoint: string, requestData?: unknown): string | null {
    if (state.activeReqAndWaitEndpoints.has(endpoint)) {
      logger.warn('reqAndWait already active for endpoint', { endpoint });
      return null;
    }
    
    // Create a new reqAndWait entry
    const requestId = generateRequestId();
    const entry: ApiLogEntry = {
      id: requestId,
      method: 'POST', // reqAndWait always starts with POST
      endpoint,
      requestData,
      success: false,
      startTime: Date.now(),
      isReqAndWait: true,
      isWaiting: true,
      getResponses: []
    };

    // Add to active tracking
    state.activeReqAndWaitEndpoints.add(endpoint);
    state.activeReqAndWaitEntries.set(endpoint, requestId);
    
    // Add to log
    addToLog(entry);
    
    // Trigger reactivity
    state.activeReqAndWaitEndpoints = new Set(state.activeReqAndWaitEndpoints);
    state.activeReqAndWaitEntries = new Map(state.activeReqAndWaitEntries);
    
    logger.debug('Started reqAndWait operation', { 
      endpoint, 
      requestId,
      activeCount: state.activeReqAndWaitEndpoints.size 
    });
    
    return requestId;
  }

  // Finish a reqAndWait operation
  function finishReqAndWait(endpoint: string): void {
    state.activeReqAndWaitEndpoints.delete(endpoint);
    state.activeReqAndWaitEntries.delete(endpoint);
    
    // Trigger reactivity
    state.activeReqAndWaitEndpoints = new Set(state.activeReqAndWaitEndpoints);
    state.activeReqAndWaitEntries = new Map(state.activeReqAndWaitEntries);
    
    logger.debug('Finished reqAndWait operation', { endpoint, activeCount: state.activeReqAndWaitEndpoints.size });
  }

  // Public API
  return {
    // Readonly state
    get state() { return state; },
    get isWaiting() { return isWaiting; },
    get isServerAvailable() { return isServerAvailable; },
    get isServerDisabled() { return state.isServerDisabled; },
    get serverErrorMessage() { return state.serverErrorMessage; },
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
    finishReqAndWait,
    resetServerState
  };
}

// Export singleton instance
export const apiStore = createApiStore();
