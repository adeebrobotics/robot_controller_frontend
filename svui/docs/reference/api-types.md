# API Response Types & Client Architecture

Core types and client architecture for HTTP communication with the Adeeb Robotics Controller (ARC) backend.

## Unified Client Architecture

The frontend communicates with the controller using [`ApiClient`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/api/client.ts). It consolidates transport, command polling, and UI request tracking into a single cohesive client:

- **Transport**: Standard HTTP methods (`get`, `post`, `request`) with normalized errors via `normalizeApiError`.
- **Command Protocol**: `reqAndWait(endpoint, payload, options)` executes the asynchronous POST-then-poll protocol with configurable budget and abort signal cancellation.
- **Request Tracking**: Optional `RequestTracker` hook tracks public requests and long-running commands as **single logical operations**, keeping high-frequency polling micro-requests untracked.

Domain APIs (`MotionApi`, `ControlApi`, `SystemApi`, `TelemetryApi`, `ConfigApi`, `WorkcellApi`) receive the unified `ApiClient` instance via [`ServerApi`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/api/server.ts), initialized in [`api-runtime.ts: initServer()`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/services/api-runtime.ts).

---

## BaseResponse

Every backend command response extends this interface. The polling protocol (`ApiClient.reqAndWait()`) checks `done` and `rslt` to determine command completion.

```ts
// src/lib/api/types/common.ts
interface BaseResponse {
  cmd_idx?: number;    // command tracking index
  rslt: number;        // uint16 result code, 0 = success
  done: boolean;       // true when command has completed
  timestamp?: number;  // Unix ms, present on instant query responses
  isStale?: boolean;   // true if data came from frontend cache fallback
}
```

Success requires `rslt === 0` and `done === true`. Any nonzero `rslt` is converted into a normalized hardware error code (`0x...`).

---

## ApiResponse\<T\>

Client-side wrapper returned by all `ApiClient` and domain API methods. This normalizes responses and error representations across both standard HTTP calls and polled commands.

```ts
type ApiResponse<T> =
  | { success: true; data: T; error?: undefined; status?: number }
  | { success: false; data?: undefined; error: ApiError; status?: number };

interface ApiError {
  code: string;       // "NETWORK_ERROR", "404", "TIMEOUT", "0x5", etc.
  message: string;
  details?: unknown;
}
```

---

## Instant Query Caching

For high-frequency telemetry and diagnostics, [`InstantQueryCache`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/api/base/cache.ts) provides in-memory caching with configurable TTL and automatic fallback to recent data (`isStale: true`) when the backend is busy or an instant poll fails within the expiry window.

---

## Command Options & Timeouts

```ts
interface CommandOptions extends HttpRequestOptions {
  maxAttempts?: number;  // default 100
  waitTime?: number;     // default 50 ms
}

// src/lib/api/payloads.ts
export const REQ_OP_REQ_OPTS = { waitTime: 5000, maxAttempts: 20 };
export const COE_VALUE_REQ_OPTS = { waitTime: 50, maxAttempts: 12 };
export const COE_META_REQ_OPTS = { waitTime: 20, maxAttempts: 10 };
export const CALIB_REQ_OPTS = { waitTime: 2000, maxAttempts: 10 };
export const MOTION_REQ_OPTS = { waitTime: 100, maxAttempts: 300 }; // 30s timeout
```
