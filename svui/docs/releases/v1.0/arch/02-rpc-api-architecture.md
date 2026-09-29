
# Controller RPC/API Architecture

**Status:** Accepted target architecture  
**Parent:** [01-macro-architecture.md](./01-macro-architecture.md)  
**Date:** September 2026

## 1. Purpose

This document specifies the controller RPC surface and the HMI transport layer that consumes it. The controller exposes a typed, versioned interface organized by domain. The HMI maps that interface onto modular API clients, isolating wire semantics behind adapters so domain services and stores consume stable contracts regardless of transport.

Two planes share the surface:

- **Telemetry plane** — controller-published observations. Specified in [04-telemetry-architecture.md](./04-telemetry-architecture.md).
- **Command plane** — explicit operations with lifecycle. Specified in [03-command-lifecycle.md](./03-command-lifecycle.md).

## 2. Controller RPC domains

The controller organizes its RPC surface by capability domain. Each domain has a stable contract; transport implementation is replaceable behind it.

| Domain | Responsibilities | Example operations |
| --- | --- | --- |
| `session` | Connect, version, capabilities, heartbeat, controller identity | `connect`, `getVersion`, `getCapabilities`, `heartbeat` |
| `telemetry` | Subscribe, snapshot, stream health, event delivery | `subscribe`, `getSnapshot`, `getStreamHealth` |
| `motion` | Axis/group moves, jog, stop, emergency-stop request, progress | `axisJog`, `groupMovePos`, `groupMoveRel`, `stop`, `emergencyStop` |
| `device` | Servo, alarms, modes, I/O, fieldbus lifecycle | `setServo`, `clearAlarms`, `setOpMode`, `writeDigOut`, `initNetwork` |
| `configuration` | Get, validate, save, activate, revision, change notification | `getConfig`, `validateConfig`, `saveConfig`, `activateConfig`, `getRevision` |
| `workcell` | Frames, conveyors, fixtures, calibration, cycle operations | `convSetSpd`, `convCalibratePos`, `groupConvTrackPickup`, `groupContDescend` |
| `diagnostics` | EtherCAT nodes, CoE reads/writes, logs, health | `getSlaveCount`, `coeRead`, `coeWrite`, `getObjectInfo` |
| `jobs` | Script/trajectory validation, submission, execution, cancellation, result | `validateJob`, `submitJob`, `cancelJob`, `getJobStatus` |

The HMI API modules mirror these domains. A domain service consumes one or more API modules; an API module exposes one domain.

## 3. Request and response envelopes

### 3.1 Command envelope

Commands carry stable identity, scope, lifecycle metadata, and an expected configuration revision. The controller validates against authoritative state before execution.

```ts
interface CommandRequest<T> {
  commandId: string;            // UUID, unique per intent
  idempotencyKey: string;       // stable across retry of the same intent
  controllerId: string;
  workcellId?: string;
  kind: string;                 // domain-qualified, e.g. 'motion.axisJog'
  issuedAt: number;
  deadlineAt?: number;
  expectedConfigRevision?: string;
  payload: T;
}

interface CommandStatus<R = unknown> {
  commandId: string;
  state:
    | 'accepted'
    | 'queued'
    | 'executing'
    | 'completed'
    | 'cancelled'
    | 'timed_out'
    | 'failed';
  acceptedAt?: number;
  completedAt?: number;
  result?: R;
  requested?: unknown;          // echoed request payload
  effective?: unknown;          // controller-normalized values
  error?: {
    code: string;
    detail: string;
    retryable: boolean;
  };
}
```

`requested` and `effective` let the controller normalize values (clamp to limits, resolve frames) and report what it actually executed. The HMI presents the effective result, not the requested draft.

### 3.2 Telemetry envelope

Telemetry carries controller-published observations with sequencing, freshness, and scope metadata. Full semantics: [04-telemetry-architecture.md](./04-telemetry-architecture.md).

```ts
interface TelemetryEnvelope<T> {
  schemaVersion: string;
  controllerId: string;
  workcellId?: string;
  stream: 'status' | 'position' | 'io' | 'trajectory' | 'event';
  sequence: number;
  timestamp: number;       // controller time
  receivedAt: number;      // HMI time
  configRevision?: string;
  quality: 'good' | 'stale' | 'degraded' | 'invalid';
  data: T;
}
```

### 3.3 Versioning and capabilities

The session domain negotiates `schemaVersion` and a capability set at connect. Capabilities declare which streams, command kinds, and config features the controller supports. The HMI gates features on capabilities rather than version sniffing.

```ts
interface ControllerCapabilities {
  telemetryStreams: Array<'status' | 'position' | 'io' | 'trajectory' | 'event'>;
  transport: Array<'sse' | 'websocket' | 'polling'>;
  commandKinds: string[];
  configFeatures: Array<'revision' | 'validate' | 'activate' | 'diff'>;
  workcells: number;          // count managed by this controller
  safety: {
    stopKinds: Array<'emergency' | 'protective' | 'quick'>;
    reportsSafetyState: boolean;
  };
}
```

Capability negotiation lets the HMI adopt stream telemetry, command resources, and config revisioning incrementally as the controller exposes them, with polling and legacy adapters as fallback.

## 4. Transport mapping

Logical RPC domains map onto physical transports. The mapping is encapsulated in the API modules; domain services and stores consume typed methods and envelopes.

| Domain | Preferred transport | Fallback |
| --- | --- | --- |
| `session` | HTTP request/response | — |
| `telemetry` | SSE or WebSocket stream | Instant-query polling (`getStatusInst`) |
| `motion`, `device`, `workcell`, `configuration`, `jobs` | HTTP request/response or JSON-RPC over WebSocket | POST + GET polling adapter |
| `diagnostics` | HTTP request/response | — |

The telemetry transport selection lives in `TelemetryService`; command transport selection lives in the command adapter. Switching transport requires no change to stores, services, or components.

## 5. Legacy protocol adapter

The current controller uses a POST-and-poll protocol: `POST /endpoint` with `{ cmd_idx, ...payload }` returns `{ done: false }`, then `GET /endpoint/{cmd_idx}` polls every 50 ms until `{ done: true, rslt: 0 }`, with a 60-second master timeout. The default command polling deadline is 40 attempts (~2 seconds excluding HTTP time); `requestOp` uses 20 attempts at 5-second intervals, but remains capped by the master timeout.

The adapter maps legacy wire semantics onto the target command lifecycle:

| Legacy | Target lifecycle state |
| --- | --- |
| `POST` returns `{ done: false }` | `accepted` |
| Poll returns `{ done: false }` | `executing` |
| Poll returns `{ done: true, rslt: 0 }` | `completed` |
| Poll returns `{ done: true, rslt: != 0 }` | `failed` (structured error from `rslt`) |
| Max poll attempts exceeded | `timed_out` |
| Master timeout (35 s) | circuit breaker → `SERVER_DISABLED` |

`cmd_idx` maps to the controller operation identity; the HMI-generated `commandId` and `idempotencyKey` are carried alongside it. The adapter is the single location where `cmd_idx`, `done`, and `rslt` are interpreted. When the controller exposes native command resources (`POST /commands/{kind}`, `GET /commands/{commandId}`), the adapter is removed and the API modules call the native contract directly.

## 6. HMI API module structure

The transport layer is split by domain. `server.ts` re-exports the modules as a compatibility facade during migration.

```text
src/lib/api/
├── client.ts              # session, base URL, auth, timeouts, interceptors
├── types/                 # RPC DTOs, envelopes, errors, capabilities
├── telemetry.api.ts       # stream subscription and instant queries
├── motion.api.ts          # axis/group/workcell motion and stop
├── control.api.ts         # servo, alarms, I/O
├── config.api.ts          # load, validate, save, activate, revision
├── workcell.api.ts        # conveyors, fixtures, frames, cycles
└── system.api.ts          # controller lifecycle, EtherCAT, diagnostics, CoE
```

Each module exposes typed methods in domain terms. `motion.api.ts` works with `MotionCommand` objects and calls `axisMoveRel` or `groupMovePos` underneath; the wire names stay at the edge. `telemetry.api.ts` exposes `subscribe()` and `getSnapshot()`; the transport (SSE, WebSocket, or polling) is internal.

`server.ts` composes the modules into the existing `ServerApi` shape so current callers continue working without import changes. The facade is removed once all consumers import domain modules directly.

## 7. Dependency rules

The dependency direction is strict and one-way:

```text
Components ──> Services ──> API modules ──> client.ts ──> transport
              │              │
              ▼              ▼
            Stores        DTO types
```

- Components import feature services and stores; transport clients are service-layer dependencies.
- Stores import domain types and store actions; RPC mechanics and subscription lifecycle live in services and transport.
- Services import API interfaces, stores, validators, and logging abstractions.
- API modules import the shared client and DTO types only.
- The shared client imports no stores or services.
- Legacy `cmd_idx`/`done`/`rslt` mapping is isolated in the controller adapter.
- Controller and HMI DTOs are distinct from presentation models; services translate between them.

This keeps the transport replaceable and the domain layer testable against mock API modules.

## 8. Error model

Errors are structured across every boundary. The HMI distinguishes transport failures, controller faults, validation rejections, safety inhibition, and timeouts — each with different operator meaning and recovery path.

```ts
interface DomainError {
  code: string;
  message: string;
  source: 'transport' | 'controller' | 'validation' | 'safety' | 'timeout';
  retryable: boolean;
  commandId?: string;
  details?: unknown;
}
```

| Source | Meaning | Recovery |
| --- | --- | --- |
| `transport` | Network failure, proxy error, parse error | Reconnect, retry if idempotent |
| `controller` | Controller rejected or faulted (`rslt != 0`, alarm) | Surface to operator; clear alarms where permitted |
| `validation` | HMI or controller schema/limit validation failed | Correct input; resubmit |
| `safety` | Safety system inhibited operation | Acknowledge safe state; follow approved reset |
| `timeout` | Deadline or master timeout elapsed | Check controller health; reset circuit breaker |

The API layer translates HTTP status and backend `rslt` codes into `DomainError`. Services attach `commandId` and context. Stores hold error state for UI display. Components render and offer recovery actions.

## 9. Proxy and gateway boundary

The SvelteKit proxy (browser) or Tauri IPC (desktop) mediates frontend↔controller communication. The gateway provides:

- **Network isolation** — the browser reaches the controller through a controlled access point; CORS and network policy are handled at the proxy.
- **Target configuration** — controller address and port are stored in HTTP-only cookies, persisting across sessions without JavaScript access. The current route `/api/config/server` is proxy-target configuration; the target name `/api/proxy/target` makes the distinction from robot configuration explicit.
- **Request coordination** — the controller processes commands serially; the proxy maintains a FIFO queue, serializing operations and preventing race conditions. GET requests use a 250 ms timeout; POST operations use 30 s.
- **Error translation** — backend errors map to HTTP status codes (503 server busy, 408 timeout, 500 proxy error, 400 invalid config) and then to `DomainError`.

For plant and vendor integration, a versioned controller gateway exposes normalized state and bounded commands to external HMIs. The gateway preserves command identity and lifecycle, prevents duplicate commands on reconnect, rate-limits writes, logs operator identity, and distinguishes simulation from live. Integration patterns: [11-integration-and-deployment.md](./11-integration-and-deployment.md).

## 10. Cross-references

- [01-macro-architecture.md](./01-macro-architecture.md) — overview and index
- [03-command-lifecycle.md](./03-command-lifecycle.md) — command identity, states, queueing, reconciliation
- [04-telemetry-architecture.md](./04-telemetry-architecture.md) — telemetry envelope, streams, buffering, freshness
- [05-hmi-data-layer.md](./05-hmi-data-layer.md) — domain stores and reactive isolation
- [06-service-architecture.md](./06-service-architecture.md) — service responsibilities and orchestration
- [11-integration-and-deployment.md](./11-integration-and-deployment.md) — gateway, deployment, vendor integration
