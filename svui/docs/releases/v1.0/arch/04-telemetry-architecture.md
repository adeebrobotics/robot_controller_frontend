
# Telemetry Architecture

**Status:** Accepted target architecture  
**Parent:** [01-macro-architecture.md](./01-macro-architecture.md)  
**Date:** September 2026

## 1. Purpose

The telemetry data plane delivers controller-published observations to the HMI: positions, poses, velocities, servo state, alarms, I/O, trajectory progress, and controller events. One `TelemetryService` owns acquisition per controller session and workcell scope. Stores consume normalized envelopes; the render loop samples a latest-frame buffer independently of Svelte reactivity.

This document specifies the telemetry envelope, data classification, transport, sequencing and freshness, buffering, thresholded publication, backpressure, adaptive rate, and subscription ownership. The command plane is specified in [03-command-lifecycle.md](./03-command-lifecycle.md).

## 2. Telemetry envelope

Every telemetry delivery is normalized into an envelope before reaching stores or the render buffer:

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

Field semantics:

- `sequence` is monotonic per stream. The HMI rejects packets with a sequence older than the current frame, detecting drops and reordering.
- `timestamp` is controller time, used to order observations and compute staleness against the controller clock.
- `receivedAt` is HMI time, used for freshness indicators and the control-link watchdog.
- `configRevision` ties the observation to a configuration snapshot. A revision mismatch triggers a configuration reload (see [07-configuration-lifecycle.md](./07-configuration-lifecycle.md)).
- `quality` distinguishes good data from stale, degraded, or invalid samples. The HMI surfaces quality rather than silently presenting stale data as current.
- `workcellId` scopes the observation when the controller manages multiple workcells.

The envelope is transport-agnostic. SSE, WebSocket, and polling fallback all produce the same shape; stores and the render buffer consume it uniformly.

## 3. Data classification

Telemetry divides into two classes with different delivery policies:

| Class | Examples | Policy |
| --- | --- | --- |
| **Latest-state** | Positions, velocities, servo state, mode, I/O values | Coalesce intermediate frames; prefer newest valid frame; render loop samples latest |
| **Event** | Alarms, command transitions, configuration changes, controller events | Ordered delivery; no silent drops; append to event log and trigger reactive updates |

Latest-state data is observational: a late frame older than the current frame is discarded, and intermediate frames may be coalesced when the renderer or main thread is behind. Event data is operational: alarms and command transitions require explicit handling and must reach the operator.

The `stream` field in the envelope distinguishes the classes. `TelemetryService` applies the appropriate policy per stream.

## 4. Transport

The telemetry transport is selected by capability negotiation at session connect (see [02-rpc-api-architecture.md](./02-rpc-api-architecture.md) §3.3) and encapsulated in `TelemetryService`.

| Transport | Use | Characteristics |
| --- | --- | --- |
| SSE | Preferred one-way stream | Lightweight, HTTP-based, controller-published, automatic reconnect |
| WebSocket | Bidirectional or binary telemetry | Lower overhead, supports binary encoding, used when WebTransport or shared-memory IPC is unavailable |
| Instant-query polling | Fallback when no stream is available | `getStatusInst()` at configured interval; current production baseline |

The transport selection is internal to `TelemetryService`. Stores, services, and components consume normalized envelopes regardless of transport. Switching from polling to stream requires no change to consumers.

### Polling fallback

The current baseline uses dual-timer polling in the runtime store:

- **Position timer** — 200 ms production, 1000 ms dev/test; updates `controllerStatus` and sets `positionUpdatedAt` to gate Viz3D redraws.
- **Status timer** — 5 s automatic; updates `controllerStatus` and `statusHealth`; paused while position timer runs.

The two timers are mutually exclusive to avoid redundant `getStatusInst()` calls. `positionThreshold` (350 ms production) prevents redundant updates when the previous update was recent; `pendingPositionRequest` prevents duplicate in-flight requests.

In the target architecture, `TelemetryService` owns this polling as the fallback path. The dual-timer mutual exclusion becomes an internal rate-policy detail; the store contract (thresholded publication, `positionUpdatedAt` gating) is preserved so the migration is transparent to consumers.

## 5. Sequencing and freshness

`TelemetryService` validates every packet before publication:

```text
Packet received
  -> schemaVersion check (reject unknown schema)
  -> sequence check (reject if sequence <= current)
  -> timestamp check (reject if controller timestamp older than current frame)
  -> quality check (mark stale/degraded/invalid)
  -> configRevision check (trigger reload on mismatch)
  -> publish to latest-frame buffer and thresholded store path
```

Staleness is computed from `receivedAt` against the current HMI time and the configured stale timeout (5500 ms in the current baseline: status tracking interval + 500 ms margin). A telemetry feed that has not delivered a fresh packet within the stale window is marked `stale`; the HMI displays the stale age and inhibits commands that depend on fresh position (jog, move-to-target).

The freshness indicator is visible to the operator. Stale telemetry is presented as stale, with age, rather than as current truth.

## 6. Latest-frame buffer

High-rate position telemetry feeds a latest-frame buffer that the render loop samples independently of Svelte reactivity:

```text
TelemetryService
  -> validate packet
  -> write to latest-frame buffer (Float64Array or immutable frame object)
  -> signal frame available (sequence/timestamp updated)

Three.js requestAnimationFrame loop
  -> sample latest valid frame from buffer
  -> if frame sequence changed since last render:
       RobotModel.getPartOrientations(frame.position)
       apply incremental mesh transforms
  -> render scene
```

The buffer holds the newest valid frame. The render loop samples at display cadence (up to 60 FPS) and computes kinematics only when the sampled pose changes. Intermediate frames between renders are coalesced; the renderer always sees the latest.

A `Float64Array` or immutable frame object suffices for the initial implementation. `SharedArrayBuffer` is an optional later optimization requiring cross-origin isolation and deliberate memory ownership; it is not a prerequisite for the architecture.

The buffer is owned by `TelemetryService` and exposed to the render loop through a read interface. It is not a Svelte store and does not trigger reactive updates.

## 7. Thresholded store publication

The Svelte reactive path runs at a lower frequency than the render path. `TelemetryService` publishes to `telemetryStore` and `deviceStore` only for operator-visible changes:

| Change type | Publication |
| --- | --- |
| Alarm transition (new alarm, cleared alarm) | Immediate to `deviceStore` |
| Servo state change | Immediate to `deviceStore` |
| Command progress (accepted, executing, completed, failed) | Immediate to `commandStore` |
| Stale/quality transition | Immediate to `deviceStore` |
| Position delta > threshold (e.g. 0.1 mm or configured) | To `telemetryStore` |
| Bounded chart sample (e.g. every N frames or T ms) | To `telemetryStore` |
| Mode or config revision change | Immediate to `deviceStore`/`configStore` |

Position deltas below the threshold do not trigger store updates. The render loop still sees every frame through the latest-frame buffer; the Svelte component tree updates only when an operator-visible value changes. This preserves UI responsiveness under high-rate telemetry.

The threshold is a policy parameter, configured per deployment. The current `positionThreshold` (350 ms production) is a time-based gate; the target adds value-based deltas so a static robot does not trigger store updates while a moving one does.

## 8. Backpressure and adaptive rate

Telemetry is observational. When consumers cannot keep up, the system prefers a fresh frame over a complete backlog.

**Latest-state backpressure:** the latest-frame buffer holds one frame. If the render loop or store publication falls behind, intermediate frames are coalesced. The consumer always sees the newest valid state.

**Event backpressure:** events are ordered and buffered. If the event consumer falls behind, events queue rather than drop. A bounded event queue with overflow logging prevents unbounded memory growth while preserving operator-visible transitions.

**Adaptive rate policy:** `TelemetryService` selects the telemetry rate based on:

- Active consumers (3D view and jog panel active → higher rate; only health status needed → lower rate).
- Document visibility (hidden tab → reduced rate or paused stream).
- Simulation mode (sample data generated at configured rate).
- Controller capability (negotiated stream rate).

The adaptive rate is a performance policy. Controller execution and safety do not depend on HMI refresh rate; the controller enforces motion safety regardless of how often the HMI samples telemetry.

## 9. TelemetryService ownership

`TelemetryService` is the sole owner of controller observation acquisition:

- **One subscription per controller session and workcell scope.** Multiple consumers (3D, jog, status, charts) share the subscription through reference-counted ownership or explicit start/stop.
- **Transport selection** based on negotiated capabilities; stream preferred, polling fallback.
- **Sequencing and freshness validation** on every packet.
- **Latest-frame buffer** write and render-loop read interface.
- **Thresholded publication** to `telemetryStore` and `deviceStore`.
- **Reconnect with bounded backoff** on stream loss or session drop.
- **Visibility policy** — reduce or pause rate when the document is hidden.
- **Fan-out** to multiple consumers without duplicate subscriptions.

Stores do not create intervals or subscriptions. Components do not call telemetry endpoints directly. The service exposes `startTracking(scope)`, `stopTracking(scope)`, and `getLatestFrame()` for the render loop.

When multiple consumers need telemetry (e.g. jog panel and 3D view both active), the service maintains one subscription and fans out. When the last consumer stops, the subscription is released. The current `startPositionTracking()`/`stopPositionTracking()` delegation from `roboVizStore` to the runtime store becomes a reference-counted ownership model in `TelemetryService`.

## 10. Multi-workcell scoping

When the controller manages multiple workcells, telemetry is scoped by `workcellId`:

- The envelope carries `workcellId`.
- `TelemetryService` maintains per-scope subscriptions or a single subscription with workcell-scoped fan-out.
- `telemetryStore` holds per-workcell projections; the active workcell selection determines which projection drives the 3D view and jog panel.
- Sequence and freshness tracking is per-scope; a stale workcell does not mark the entire feed stale.

The HMI presents workcell selection when multiple workcells are configured. Telemetry, commands, and configuration are all scoped consistently (see [08-workcell-domain.md](./08-workcell-domain.md)).

## 11. Migration from polling

The current dual-timer polling architecture (200 ms position / 5 s health, mutual exclusion, `positionUpdatedAt` gating) is the compatibility baseline. The migration path:

1. `TelemetryService` wraps the existing polling as the fallback transport, preserving the dual-timer behavior internally.
2. The latest-frame buffer is introduced; the render loop samples from it instead of reacting to `positionUpdatedAt`.
3. Thresholded store publication replaces the `positionUpdatedAt` gate; `telemetryStore` and `deviceStore` receive operator-visible changes.
4. When the controller exposes an SSE or WebSocket stream, `TelemetryService` switches transport. Stores, services, and components are unchanged.
5. The dual-timer mutual exclusion becomes an internal rate-policy detail; the store contract is preserved.

The migration is transparent to consumers. Panels continue reading `telemetryStore` projections; the 3D renderer continues sampling the latest frame; the jog panel continues deriving from configuration and telemetry.

## 12. Cross-references

- [01-macro-architecture.md](./01-macro-architecture.md) — overview and index
- [02-rpc-api-architecture.md](./02-rpc-api-architecture.md) — telemetry envelope in the RPC surface, transport mapping
- [03-command-lifecycle.md](./03-command-lifecycle.md) — command plane, telemetry reconciliation
- [05-hmi-data-layer.md](./05-hmi-data-layer.md) — telemetryStore, deviceStore, reactive isolation
- [09-visualization-architecture.md](./09-visualization-architecture.md) — latest-frame buffer to render loop pipeline
- [06-service-architecture.md](./06-service-architecture.md) — TelemetryService responsibilities
