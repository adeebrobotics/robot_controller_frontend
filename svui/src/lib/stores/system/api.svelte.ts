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
  responseTimes: number[];
  isTracking: boolean;
  // Master timeout mechanism
  masterTimeoutStartTime: number | null;
  masterTimeoutId: number | null;
  isServerDisabled: boolean;
  serverErrorMessage: string | null;
}

const MAX_LOG_ENTRIES = 1000;
const MAX_RESPONSE_TIME_SAMPLES = 10;
const API_TRACKING_STORAGE_KEY = 'adeeb-api-activity-tracking';
let initialTrackingEnabled = false;
if (typeof window !== 'undefined') {
  try {
    initialTrackingEnabled = window.localStorage.getItem(API_TRACKING_STORAGE_KEY) === 'true';
  } catch {
    // Keep API activity tracking off when browser storage is unavailable.
  }
}
// Circuit breaker for all continuously pending API work. Set to 120s to safely
// accommodate long-running operations (such as req_op at 100s) with buffer.
export const MASTER_TIMEOUT_MS = 120000;

export function createApiStore() {
  // Private reactive state
  const activeRequestControllers = new Set<AbortController>();
  const activeRequestIds = new Set<string>();
  const activeRequestStartedAt = new Map<string, number>();
  let state = $state<ApiStoreState>({
    pendingCount: 0,
    log: [],
    responseTimes: [],
    isTracking: initialTrackingEnabled,
    // Master timeout state
    masterTimeoutStartTime: null,
    masterTimeoutId: null,
    isServerDisabled: false,
    serverErrorMessage: null
  });

  // Derived state
  const isWaiting = $derived(state.pendingCount > 0);
  const isServerAvailable = $derived(!state.isServerDisabled);

  function recordResponseTime(duration: number): void {
    if (!Number.isFinite(duration) || duration < 0) return;
    state.responseTimes = [...state.responseTimes.slice(-(MAX_RESPONSE_TIME_SAMPLES - 1)), duration];
  }

  function abortActiveRequests(reason: string): void {
    for (const controller of activeRequestControllers) {
      controller.abort(new DOMException(reason, 'AbortError'));
    }
    activeRequestControllers.clear();
  }

  function finalizeOpenRequests(error: ApiError): void {
    const endTime = Date.now();
    for (const startTime of activeRequestStartedAt.values()) {
      recordResponseTime(endTime - startTime);
    }
    state.log.forEach(entry => {
      if (!entry.endTime) {
        entry.endTime = endTime;
        entry.duration = endTime - entry.startTime;
        entry.success = false;
        entry.error = error;
      }
    });
    state.pendingCount = 0;
    activeRequestIds.clear();
    activeRequestStartedAt.clear();
    state.log = [...state.log];
  }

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
      abortActiveRequests('Master request timeout');
      
      // Clear all pending requests
      state.pendingCount = 0;
      for (const startTime of activeRequestStartedAt.values()) {
        recordResponseTime(Date.now() - startTime);
      }
      activeRequestIds.clear();
      activeRequestStartedAt.clear();
      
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
    abortActiveRequests('Server state reset');
    finalizeOpenRequests({ code: 'CANCELLED', message: 'Server state reset' });
    clearMasterTimeout();
    state.isServerDisabled = false;
    state.serverErrorMessage = null;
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
    activeRequestIds.add(requestId);
    activeRequestStartedAt.set(requestId, entry.startTime);
    
    // Keep API activity history optional while retaining request lifecycle and
    // cancellation tracking for controller operations.
    if (state.isTracking) addToLog(entry);
    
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
    const wasActive = activeRequestIds.delete(requestId);
    const startTime = activeRequestStartedAt.get(requestId);
    activeRequestStartedAt.delete(requestId);
    if (!entry && !wasActive) {
      logger.warn('API finish request: entry not found', { requestId });
      return;
    }
    if (entry?.endTime) {
      logger.debug('API finish request ignored: request already completed', { requestId });
      return;
    }

    // Regular request completion
    const endTime = Date.now();
    if (wasActive && startTime !== undefined) recordResponseTime(endTime - startTime);
    if (entry) {
      entry.endTime = endTime;
      entry.duration = endTime - entry.startTime;
      entry.success = true;
      entry.status = options.status;
      entry.responseData = options.responseData;
    }

    // Decrement pending count
    if (wasActive) state.pendingCount = Math.max(0, state.pendingCount - 1);
    
    // Clear master timeout if no more pending requests
    if (state.pendingCount === 0) {
      clearMasterTimeout();
    }

    // Trigger reactivity by creating new log array
    if (entry) state.log = [...state.log];

    logger.debug('API Request finished', { 
      requestId, 
      duration: entry?.duration,
      pendingCount: state.pendingCount 
    });
  }

  // Fail an API request
  function failRequest(requestId: string, options: { error: ApiError; status?: number; method?: HttpMethod } = { error: { code: 'UNKNOWN', message: 'Unknown error' } }) {
    const entry = state.log.find(e => e.id === requestId);
    const wasActive = activeRequestIds.delete(requestId);
    const startTime = activeRequestStartedAt.get(requestId);
    activeRequestStartedAt.delete(requestId);
    if (!entry && !wasActive) {
      logger.warn('API fail request: entry not found', { requestId });
      return;
    }
    if (entry?.endTime) {
      logger.debug('API fail request ignored: request already completed', { requestId });
      return;
    }

    // Regular request failure
    const endTime = Date.now();
    if (wasActive && startTime !== undefined) recordResponseTime(endTime - startTime);
    if (entry) {
      entry.endTime = endTime;
      entry.duration = endTime - entry.startTime;
      entry.success = false;
      entry.status = options.status;
      entry.error = options.error;
    }

    // Decrement pending count
    if (wasActive) state.pendingCount = Math.max(0, state.pendingCount - 1);
    
    // Clear master timeout if no more pending requests
    if (state.pendingCount === 0) {
      clearMasterTimeout();
    }

    // Trigger reactivity by creating new log array
    if (entry) state.log = [...state.log];

    logger.debug('API Request failed', { 
      requestId, 
      error: options.error,
      duration: entry?.duration,
      pendingCount: state.pendingCount 
    });
  }

  // Clear the log
  function clearLog() {
    state.log = [];
    logger.debug('API log cleared');
  }

  // Cancel all active operations and finalize their log entries.
  function clearWaiting() {
    abortActiveRequests('Waiting cleared');
    finalizeOpenRequests({ code: 'CANCELLED', message: 'Waiting cleared' });
    clearMasterTimeout();
    logger.debug('API waiting cleared');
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
    get responseTimes() { return state.responseTimes; },
    get pendingCount() { return state.pendingCount; },
    get isTracking() { return state.isTracking; },

    // Methods
    beginRequest,
    finishRequest,
    failRequest,
    registerRequestCancellation(controller: AbortController) {
      activeRequestControllers.add(controller);
      return () => activeRequestControllers.delete(controller);
    },
    clearLog,
    setTracking(enabled: boolean) {
      state.isTracking = enabled;
      try {
        window.localStorage.setItem(API_TRACKING_STORAGE_KEY, String(enabled));
      } catch {
        logger.warn('Unable to save API activity tracking preference');
      }
      logger.info(`API activity tracking ${enabled ? 'started' : 'stopped'}`);
    },
    clearWaiting,
    resetServerState
  };
}

// Export singleton instance
export const apiStore = createApiStore();
