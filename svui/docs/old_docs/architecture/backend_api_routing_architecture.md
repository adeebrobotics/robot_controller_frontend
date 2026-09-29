# Backend API Routing Architecture

## Overview

The Robot Controller Frontend uses a sophisticated SvelteKit-based API routing system that acts as a **proxy/gateway** between the frontend client and the Rust-based robot controller backend. The system implements a **sequential request queue** to ensure proper coordination with the robot hardware while providing a clean REST API interface to the frontend.

## Architecture Components

### 1. SvelteKit API Routes Structure

```
svui/src/routes/api/
├── [...slug]/
│   ├── +server.ts          # Main proxy handler (catch-all route)
│   └── sample-positions.ts # Mock data for testing
└── config/
    └── server/
        └── +server.ts      # Server configuration management
```

### 2. Core Components

#### **Main Proxy Handler** (`[...slug]/+server.ts`)
- **Purpose**: Universal proxy for all robot controller API endpoints
- **Pattern**: `[...slug]` captures any path after `/api/`
- **Supported Methods**: GET, POST, PUT, DELETE, PATCH, OPTIONS
- **Key Features**:
  - Sequential request queuing
  - POST-GET polling pattern
  - Dynamic server configuration
  - Comprehensive logging
  - Error handling and timeouts

#### **Server Configuration** (`config/server/+server.ts`)
- **Purpose**: Manage robot controller server connection settings
- **Storage**: HTTP-only cookies with 7-day expiry
- **Validation**: Address/port validation with basic SSRF protection
- **Default**: `localhost:55000`

## Request Flow Architecture

### 1. Request Reception
```
Frontend Client → SvelteKit API Route → Proxy Handler
                     ↓
              Extract endpoint from slug
                     ↓
              Load server config from cookies
```

### 2. Request Processing Pipeline

#### **GET Requests**
```
GET Request → Queue → Process (250ms timeout) → Response
```
- **Timeout**: 250ms maximum wait time
- **Error**: 408 if timeout exceeded
- **Queue**: Sequential processing

#### **POST Requests (with Polling)**
```
POST Request → Check if busy → Queue Initial POST → Poll Loop → Response
                    ↓ (if busy)
              Return 503 "Server Busy"
```
- **Concurrency**: Only one POST operation at a time
- **Polling**: Continuous GET requests until completion
- **Timeout**: 30 seconds maximum
- **Interval**: 100ms between polls

#### **Other HTTP Methods**
```
PUT/DELETE/PATCH/OPTIONS → Queue as GET → Process → Response
```

## Sequential Queue System

### Queue Architecture
```typescript
interface QueuedRequest {
    id: string;                           // Unique request identifier
    type: 'GET' | 'POST_INITIAL' | 'POST_POLL';
    url: string;                          // Target robot controller URL
    options: RequestInit;                 // HTTP request options
    resolve: (response: Response) => void; // Promise resolver
    reject: (error: any) => void;         // Promise rejector
    timestamp: number;                    // Request creation time
    timeout?: number;                     // Optional timeout (GET only)
}
```

### Processing Flow
1. **Queue Request**: Add to FIFO queue with promise wrapper
2. **Start Processor**: Auto-start if not already running
3. **Sequential Processing**: One request at a time
4. **Timeout Check**: Validate GET request timeouts
5. **Execute Request**: Fetch to robot controller
6. **Resolve/Reject**: Complete promise chain
7. **Continue**: Process next request or stop

### Queue Benefits
- **Prevents Race Conditions**: No concurrent API calls to robot
- **Resource Protection**: Hardware can't handle simultaneous operations
- **Timeout Management**: Prevents hanging requests
- **Error Isolation**: Individual request failures don't affect queue
- **Logging**: Complete request lifecycle tracking

## POST-GET Polling Pattern

The robot controller uses an asynchronous operation pattern where POST requests initiate operations and GET requests check status.

### Polling Workflow
```
1. POST /endpoint → { job_id: "123", done: false, rslt: 0 }
2. GET /endpoint  → { job_id: "123", done: false, progress: 25 }
3. GET /endpoint  → { job_id: "123", done: false, progress: 75 }
4. GET /endpoint  → { job_id: "123", done: true, rslt: 0 }
```

### Implementation Details
- **Operation ID**: Unique identifier for tracking
- **Polling Interval**: 100ms between status checks
- **Completion Check**: `done: true` or `rslt !== 0` (error)
- **Progress Reporting**: Optional progress percentage
- **Timeout**: 30 second maximum operation time

## Server Configuration System

### Configuration Storage
```typescript
interface ServerConfig {
    address: string;  // Robot controller IP/hostname
    port: string;     // Robot controller port
}
```

### Storage Mechanism
- **Method**: HTTP-only cookies
- **Expiry**: 7 days
- **Security**: Basic SSRF protection
- **Default**: `localhost:55000`

### Validation Rules
- **Address**: Non-empty string, no protocols or @ symbols
- **Port**: Valid integer 1-65535
- **Security**: Prevents obvious SSRF attempts

## Error Handling Strategy

### Error Types and Responses

| Error Type | HTTP Status | Description |
|------------|-------------|-------------|
| Server Busy | 503 | Another POST operation in progress |
| Request Timeout | 408 | GET request exceeded 250ms timeout |
| Operation Timeout | 408 | POST operation exceeded 30s timeout |
| Proxy Error | 500 | Network/connection failure to robot |
| Invalid Config | 400 | Invalid server configuration |
| Parse Error | 500 | Invalid response from robot controller |

### Retry Strategy
- **Server Busy (503)**: Client should retry after 1 second
- **Timeouts (408)**: Client should retry with exponential backoff
- **Other Errors**: Client should handle based on error type

## Logging Architecture

### Log Levels
- **Debug**: Request details, queue operations, response status
- **Info**: Operation lifecycle, completions
- **Warn**: Timeouts, retries, configuration issues
- **Error**: Failures, parsing errors, network issues

### Log Categories
- **Queue Operations**: Request queuing, processing, completion
- **Proxy Operations**: Request forwarding, response handling
- **POST-GET Polling**: Operation tracking, status updates
- **Configuration**: Server config changes, validation

## Security Considerations

### Input Validation
- **Endpoint Slug**: Passed through (robot controller validates)
- **Server Config**: Strict validation with SSRF protection
- **Headers**: Host header removed to prevent confusion

### Request Isolation
- **Cookie-based Config**: Per-session server configuration
- **No State Sharing**: Each request handled independently
- **Header Sanitization**: Remove problematic headers

## Performance Characteristics

### Throughput
- **GET Requests**: ~4 requests/second (250ms timeout)
- **POST Operations**: 1 concurrent operation maximum
- **Queue Processing**: 100 requests/second theoretical (10ms delay)

### Latency
- **GET Requests**: 250ms maximum (timeout)
- **POST Operations**: Variable (depends on robot operation)
- **Queue Overhead**: ~10ms per request

### Memory Usage
- **Queue Size**: Unbounded (relies on timeout cleanup)
- **Request Storage**: Minimal (promise-based)
- **Logging**: Configurable levels

## Future Enhancements

### Potential Improvements
1. **Queue Size Limits**: Prevent memory exhaustion
2. **Priority Queuing**: Urgent requests bypass normal queue
3. **Request Deduplication**: Avoid duplicate operations
4. **Metrics Collection**: Performance monitoring
5. **Circuit Breaker**: Automatic failure handling
6. **Connection Pooling**: Reuse connections to robot controller

### Monitoring Needs
- Queue depth and processing time
- Request success/failure rates
- Robot controller response times
- Memory usage and garbage collection

## API Usage Examples

### GET Request
```javascript
// Frontend request
const response = await fetch('/api/robot/status');
// → Queued and processed within 250ms
```

### POST Request (with polling)
```javascript
// Frontend request
const response = await fetch('/api/robot/move', {
    method: 'POST',
    body: JSON.stringify({ x: 100, y: 200, z: 50 })
});
// → Automatic POST-GET polling until completion
```

### Server Configuration
```javascript
// Update robot controller address
await fetch('/api/config/server', {
    method: 'POST',
    body: JSON.stringify({
        address: '192.168.1.100',
        port: '55000'
    })
});
```

## Conclusion

This architecture provides a robust, scalable proxy layer that abstracts the complexity of robot controller communication while ensuring safe, sequential access to hardware resources. The queue system prevents race conditions, the polling pattern handles asynchronous operations, and comprehensive error handling ensures reliable operation.

The design prioritizes:
- **Safety**: Sequential hardware access
- **Reliability**: Comprehensive error handling
- **Performance**: Optimized timeouts and polling
- **Maintainability**: Clear separation of concerns
- **Observability**: Detailed logging and monitoring
