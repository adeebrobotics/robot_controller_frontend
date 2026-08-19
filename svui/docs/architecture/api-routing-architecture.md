# API Routing Architecture

The application implements a SvelteKit-based API proxy layer that mediates all communication between the frontend and the robot controller backend. This architecture provides security, configuration management, and request coordination for hardware operations.

## Proxy Layer Purpose

The SvelteKit proxy serves as an intermediary between the browser-based frontend and the robot controller backend (typically running on `localhost:55000`). The proxy layer exists for several critical reasons:

**Security Isolation** — The browser cannot directly access the robot controller due to CORS restrictions and network security policies. The proxy provides a controlled access point with validation and sanitization.

**Configuration Management** — Server connection details (address, port) are stored in HTTP-only cookies on the client side, allowing users to configure the backend connection without exposing credentials to JavaScript. See [Store APIs](../reference/store-apis.md) for configuration store methods.

**Request Coordination** — The robot controller backend is a single-threaded system that cannot handle concurrent operations safely. The proxy implements a sequential request queue to serialize all operations and prevent race conditions.

## Sequential Request Queue

The proxy implements a FIFO (First-In-First-Out) request queue that processes all requests sequentially. This design is non-negotiable due to the hardware's limitations.

**Design Rationale:**
- The robot controller cannot process multiple commands simultaneously
- Concurrent operations would cause undefined behavior and potential safety hazards
- Hardware resources (EtherCAT bus, servo controllers) require exclusive access during operations
- Sequential processing guarantees deterministic behavior

**Queue Processing:**
1. Requests arrive at the proxy from the frontend
2. Each request is added to the queue with a unique ID
3. The queue processor handles requests one at a time
4. Each request waits for the previous request to complete
5. Responses are returned to the frontend in order

**Timeout Management:**
- GET requests have a 250ms timeout (fast status queries)
- POST operations have a 30-second timeout (slow mechanical operations)
- Timeouts prevent the queue from blocking indefinitely
- Timed-out requests return appropriate error codes

The queue system is implemented in the SvelteKit route handler and is transparent to the frontend. The frontend sees standard REST API calls; the proxy handles all coordination internally.

## POST-GET Polling Pattern

Robot controller operations follow an asynchronous execution model. Commands are not instantaneous — they require mechanical movement, sensor feedback, and state transitions. The proxy implements a POST-GET polling pattern to handle these long-running operations.

**Operation Flow:**
1. Frontend sends POST request to initiate operation
2. Proxy queues the POST request and sends it to the backend
3. Backend acknowledges the command with an operation ID
4. Proxy polls the backend with GET requests to check completion status
5. Backend returns `done: true` when the operation completes
6. Proxy returns the final result to the frontend

**Why Polling Instead of WebSockets:**
- The robot controller backend uses a simple HTTP API without WebSocket support
- Polling integrates cleanly with the existing request queue
- Polling intervals (100ms) provide responsive feedback without overwhelming the backend
- The pattern is well-understood and debuggable

**Completion Detection:**
- Backend responses include a `done` boolean field
- Operations return `done: true` when complete
- Error conditions return `rslt !== 0` with error codes
- The proxy polls until `done === true` or timeout occurs

This pattern is used for all mechanical operations: axis movements, group movements, conveyor tracking, container operations, and EtherCAT state transitions. See [Server API](../reference/server-api.md) for the complete endpoint list.

## Server Configuration System

The proxy stores backend connection configuration in HTTP-only cookies, providing persistent configuration without exposing details to client-side JavaScript.

**Configuration Storage:**
- Server address and port are stored in cookies
- Cookies are HTTP-only (not accessible via JavaScript)
- Configuration persists across browser sessions
- Users can change configuration through the Settings panel

**Validation Rules:**
- Address must be a valid hostname or IP address
- Port must be a valid integer (1-65535)
- Configuration is validated before use
- Invalid configuration returns appropriate error codes

**Security Considerations:**
- HTTP-only cookies prevent XSS attacks from stealing configuration
- Basic SSRF (Server-Side Request Forgery) protection validates addresses
- No authentication tokens are stored (assumes trusted network)
- Configuration changes require user confirmation

The configuration system allows the frontend to connect to different robot controllers without redeployment. See [Connection Store](../reference/store-apis.md#connection) for configuration management methods.

## Error Handling Strategy

The proxy implements comprehensive error handling at multiple levels to provide clear feedback and prevent cascading failures.

**Error Categories:**

| Error Type | HTTP Status | Description | Recovery |
|------------|-------------|-------------|----------|
| Server Busy | 503 | Another POST operation in progress | Client retries after delay |
| Request Timeout | 408 | GET request exceeded 250ms | Client retries or reports error |
| Operation Timeout | 408 | POST operation exceeded 30s | Client reports failure |
| Proxy Error | 500 | Network failure to backend | Client reports connection error |
| Invalid Config | 400 | Invalid server configuration | User corrects configuration |
| Parse Error | 500 | Invalid backend response | Client reports error |

**Error Propagation:**
1. Backend returns error response
2. Proxy translates to appropriate HTTP status code
3. Frontend API layer receives error
4. Service layer processes error
5. Store updates error state
6. UI displays error message

**Retry Strategy:**
- Server Busy (503): Automatic retry after 1-second delay
- Timeouts (408): Client decides whether to retry
- Other errors: No automatic retry; user intervention required

See [Error Codes](../reference/error-codes.md) for the complete error code reference.

## Performance Characteristics

The proxy architecture introduces measurable overhead but provides essential safety guarantees.

**Throughput:**
- GET requests: ~4 requests/second (250ms timeout)
- POST operations: 1 concurrent operation maximum
- Queue processing: Sequential, ~10ms overhead per request
- Real-time telemetry: 200ms polling interval (production)

**Latency:**
- GET requests: 250ms maximum (timeout)
- POST operations: Variable (depends on mechanical operation)
- Queue overhead: ~10ms per request
- Network overhead: Depends on backend location

**Scalability Constraints:**
- Single-threaded backend limits concurrency
- Sequential queue prevents parallel operations
- Polling intervals balance responsiveness and load
- Timeout values prevent indefinite blocking

These characteristics are inherent to the hardware architecture and cannot be improved without backend changes. The frontend optimizes by:
- Batching status updates (see [Interval Config](../reference/interval-config.md))
- Caching instant queries (see [Server API](../reference/server-api.md#instant-queries))
- Using appropriate polling intervals for different operations

## Security Model

The proxy implements several security measures to protect both the frontend and the robot controller backend.

**Input Validation:**
- Server addresses are validated against SSRF patterns
- Port numbers are validated as integers in valid range
- Request payloads are passed through without modification (backend validates)
- Headers are sanitized to prevent injection attacks

**Access Control:**
- HTTP-only cookies prevent credential theft
- No authentication tokens (assumes trusted network environment)
- Proxy does not modify requests (backend enforces permissions)
- Configuration changes require explicit user action

**Network Isolation:**
- Frontend cannot directly access backend (CORS protection)
- Proxy acts as single point of access
- Backend can be on different network segment
- Proxy can be deployed on same host as backend

The security model assumes a trusted internal network. For internet-facing deployments, additional authentication and encryption would be required.

## Related Architecture

- [System Architecture](architecture.md) — Overall layer separation and data flow
- [Service Architecture](service-architecture.md) — Service layer patterns and error handling
- [Server API](../reference/server-api.md) — Complete endpoint reference
- [Error Codes](../reference/error-codes.md) — Error handling reference
- [Interval Config](../reference/interval-config.md) — Polling interval configuration
