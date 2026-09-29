# API Pipeline Implementation Details

## Overview

The API pipeline provides centralized request logging, global waiting state management, and overlap prevention for API calls. This document describes the implementation details for future maintenance and enhancement.

## Architecture

### Core Components

1. **Global API Store** (`src/lib/stores/system/api.svelte.ts`)
2. **BaseApi Integration** (`src/lib/api/base.ts`)
3. **API Log Card UI** (`src/lib/components/panels/server_state/api-log-card.svelte`)
4. **Status Bar Indicator** (`src/lib/components/panels/statusbar/statusbar.svelte`)

### Data Flow

```
UI Component → BaseApi → API Store → UI Components
     ↓            ↓         ↓           ↓
   Action    HTTP Request  Logging   Visual Update
```

## Implementation Details

### 1. API Store (`src/lib/stores/system/api.svelte.ts`)

#### State Structure
```typescript
interface ApiStoreState {
  pendingCount: number;                    // Global pending request count
  log: ApiLogEntry[];                     // Ring buffer (max 1000)
  waitClearVersion: number;               // Version for cancellation
  activeReqAndWaitEndpoints: Set<string>; // Tracks active endpoints
}

interface ApiLogEntry {
  id: string;           // Unique identifier
  method: HttpMethod;   // GET, POST, PUT, DELETE
  endpoint: string;     // API endpoint path
  requestData?: unknown;// Request payload
  responseData?: unknown; // Response data
  success: boolean;     // Request success status
  status?: number;      // HTTP status code
  error?: ApiError;     // Error details if failed
  startTime: number;    // Start timestamp
  endTime?: number;     // End timestamp
  duration?: number;    // Duration in milliseconds
}
```

#### Key Methods

**Request Lifecycle:**
- `beginRequest(method, endpoint, requestData)` - Start logging a request
- `finishRequest(requestId, {status, responseData})` - Complete successful request
- `failRequest(requestId, {error, status})` - Complete failed request

**Overlap Prevention:**
- `startReqAndWait(endpoint)` - Mark endpoint as active (returns false if already active)
- `finishReqAndWait(endpoint)` - Mark endpoint as inactive
- `isReqAndWaitActive(endpoint)` - Check if endpoint is active

**Control Methods:**
- `clearLog()` - Clear all log entries
- `clearWaiting()` - Cancel all active operations and clear state

#### Ring Buffer Implementation
- Maximum 1000 entries (configurable via `MAX_LOG_ENTRIES`)
- Automatic overflow handling with FIFO behavior
- Memory-efficient with proper cleanup

### 2. BaseApi Integration (`src/lib/api/base.ts`)

#### Request Method Enhancement
```typescript
protected async request<T extends BaseResponse>(
  method: HttpMethod,
  endpoint: string,
  data?: unknown,
  options: RequestOptions = {}
): Promise<ApiResponse<T>>
```

**Integration Points:**
1. **Start logging:** `apiStore.beginRequest(method, endpoint, data)`
2. **Success handling:** `apiStore.finishRequest(requestId, {status, responseData})`
3. **Error handling:** `apiStore.failRequest(requestId, {error, status})`

#### reqAndWait Enhancement with Overlap Prevention

```typescript
protected async reqAndWait<T extends BaseResponse>(
  endpoint: string,
  data?: unknown,
  options: RequestOptions & { maxAttempts?: number; waitTime?: number } = {}
): Promise<ApiResponse<T>>
```

**Overlap Prevention Logic:**
1. **Pre-check:** `apiStore.startReqAndWait(endpoint)` - Returns false if already active
2. **Error response:** Returns `OPERATION_IN_PROGRESS` error if blocked
3. **Cleanup:** `apiStore.finishReqAndWait(endpoint)` in finally block

**Clear Waiting Integration:**
- Captures `waitClearVersion` at start
- Checks version before each GET attempt
- Returns `CANCELLED` error if version changed

### 3. API Log Card UI (`src/lib/components/panels/server_state/api-log-card.svelte`)

#### Features
- **Collapsible header** with activity summary
- **Badge indicators** for waiting state and active reqAndWait operations
- **Scrollable log** with 320px height
- **Expandable entries** for detailed request/response inspection
- **Control buttons** for clearing log and canceling operations

#### Visual Design
- **Method badges:** Color-coded by HTTP method (GET=blue, POST=green, etc.)
- **Status badges:** Success/error indication with appropriate colors
- **Timestamps:** High-precision time display (HH:MM:SS.mmm)
- **Duration display:** Milliseconds or seconds based on value
- **JSON formatting:** Pretty-printed with syntax highlighting

#### State Management
```typescript
let isExpanded = false;                    // Card expansion state
let expandedEntries = new Set<string>();   // Individual entry expansion
```

### 4. Status Bar Integration

#### Indicator Logic
```svelte
{#if apiStore.isWaiting}
  <div class="flex items-center gap-1">
    <div class="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
    <span class="text-blue-600">API</span>
  </div>
{/if}
```

**Visual Elements:**
- Pulsing blue dot when API requests are pending
- Minimal space usage
- Automatic show/hide based on activity

## Overlap Prevention Mechanism

### Problem Addressed
- Prevent multiple `reqAndWait` calls to the same endpoint
- Avoid race conditions in long-running operations
- Provide clear feedback when operations are blocked

### Solution Implementation

1. **Endpoint Tracking:**
   ```typescript
   activeReqAndWaitEndpoints: Set<string>
   ```

2. **Pre-flight Check:**
   ```typescript
   if (!apiStore.startReqAndWait(endpoint)) {
     return { success: false, error: { code: 'OPERATION_IN_PROGRESS' } };
   }
   ```

3. **Guaranteed Cleanup:**
   ```typescript
   try {
     // reqAndWait logic
   } finally {
     apiStore.finishReqAndWait(endpoint);
   }
   ```

### Edge Cases Handled
- **Network failures:** Cleanup in finally block
- **Application errors:** Cleanup in finally block
- **Clear waiting:** Automatic cleanup of all active endpoints
- **Page refresh:** State resets automatically

## Clear Waiting Mechanism

### Version-Based Cancellation
```typescript
waitClearVersion: number  // Incremented on each clear operation
```

### Implementation Flow
1. **Capture version:** `const startVersion = apiStore.waitClearVersion`
2. **Check during polling:** `if (apiStore.waitClearVersion !== startVersion)`
3. **Early exit:** Return `CANCELLED` error and cleanup

### Benefits
- **Immediate response:** No waiting for next poll cycle
- **Clean cancellation:** Proper error handling
- **Resource cleanup:** All pending operations are cleared

## Performance Considerations

### Memory Management
- **Ring buffer:** Prevents unlimited growth
- **Entry cleanup:** Old entries automatically removed
- **Set operations:** Efficient O(1) lookup for active endpoints

### UI Performance
- **Virtual scrolling:** Not implemented but recommended for >1000 entries
- **Conditional rendering:** Only render expanded content when needed
- **Debounced updates:** Svelte's reactivity handles efficiently

### Network Efficiency
- **Request deduplication:** Overlap prevention reduces redundant calls
- **Proper cancellation:** Avoids unnecessary network traffic
- **Error handling:** Fast failure for blocked operations

## Configuration

### Adjustable Parameters
```typescript
const MAX_LOG_ENTRIES = 1000;              // Log buffer size
const DEFAULT_WAIT_TIME = 1000;            // reqAndWait polling interval
const maxAttempts = 10;                    // Default retry limit
```

### Environment Considerations
- **Development:** Full logging enabled
- **Production:** Consider reducing log retention for memory
- **Testing:** Mock mode supported via simulation flag

## Error Handling

### Error Types
1. **OPERATION_IN_PROGRESS:** Overlap prevention blocking
2. **CANCELLED:** Clear waiting triggered
3. **TIMEOUT:** reqAndWait exceeded max attempts
4. **NETWORK_ERROR:** Network connectivity issues
5. **REQUEST_ERROR:** Request setup problems

### Error Propagation
- Errors logged to API store
- Visual indicators in UI
- Proper error responses returned to callers

## Testing Strategy

### Unit Testing
- API store methods
- Request lifecycle
- Overlap prevention logic
- Clear waiting functionality

### Integration Testing
- BaseApi + Store integration
- UI component behavior
- End-to-end workflows

### Manual Testing Checklist
1. **Basic logging:** Verify requests appear in log
2. **Overlap prevention:** Try multiple simultaneous reqAndWait calls
3. **Clear waiting:** Cancel active operations
4. **Log capacity:** Generate >1000 entries
5. **Error handling:** Test network failures
6. **UI responsiveness:** Verify smooth interactions

## Future Enhancements

### Potential Improvements
1. **Request filtering:** Filter by method, endpoint, or status
2. **Export functionality:** Download logs as JSON/CSV
3. **Request replay:** Replay previous requests
4. **Performance metrics:** Average response times, error rates
5. **Virtual scrolling:** Handle large log volumes efficiently
6. **Request grouping:** Group related requests (e.g., POST+GET pairs)

### Scalability Considerations
- **Large datasets:** Consider pagination or virtual scrolling
- **High frequency:** Implement log level filtering
- **Memory pressure:** Add configurable retention policies
- **Network monitoring:** Add bandwidth usage tracking

## Maintenance Notes

### Common Issues
1. **Memory leaks:** Ensure proper cleanup in finally blocks
2. **State inconsistency:** Always update activeReqAndWaitEndpoints as Set
3. **UI performance:** Monitor reactivity with large log sizes
4. **Race conditions:** Rely on Set operations for thread safety

### Debugging Tips
1. **Enable debug logging:** Check browser console for API store logs
2. **Inspect state:** Use browser dev tools to examine store state
3. **Network tab:** Correlate with browser network requests
4. **Clear operations:** Use clear buttons to reset state

### Code Locations
- **Store:** `src/lib/stores/system/api.svelte.ts`
- **BaseApi:** `src/lib/api/base.ts`
- **UI Card:** `src/lib/components/panels/server_state/api-log-card.svelte`
- **Status Bar:** `src/lib/components/panels/statusbar/statusbar.svelte`
- **Integration:** `src/lib/stores/system/index.svelte.ts`

## Version History

### v1.0.0 (Initial Implementation)
- Basic request logging
- Global waiting state
- Clear waiting functionality
- UI components

### v1.1.0 (Overlap Prevention)
- Added reqAndWait overlap prevention
- Increased log capacity to 1000
- Enhanced UI indicators
- Improved error handling

---

*Last updated: December 2024*
*Implemented by: AI Assistant*
*Review by: [Maintainer Name]*
