
# Integration and Deployment

**Status:** Accepted target architecture  
**Parent:** [01-macro-architecture.md](./01-macro-architecture.md)  
**Date:** September 2026

## 1. Purpose

The HMI ships as a browser application and a Tauri desktop binary over the same domain contracts. The controller session, proxy/gateway boundary, and network model mediate frontend↔controller communication. Plant and vendor integration uses a versioned controller gateway exposing normalized state and bounded commands, keeping `svui` as the engineering tool while external HMIs supervise the cell.

This document specifies deployment targets, controller sessions, the proxy/gateway boundary, network and security model, multi-workcell connectivity, simulation versus live mode, external HMI integration, vendor patterns, and gateway responsibilities. The RPC surface is in [02-rpc-api-architecture.md](./02-rpc-api-architecture.md); command lifecycle in [03-command-lifecycle.md](./03-command-lifecycle.md).

## 2. Deployment targets

The same HMI codebase ships two ways:

| Target | Packaging | Transport | Use |
| --- | --- | --- | --- |
| Browser | SvelteKit SPA served by the proxy | HTTP/SSE/WebSocket through SvelteKit proxy | Commissioning, service, engineering on any workstation |
| Desktop | Tauri binary (Windows, macOS, Linux) | HTTP/SSE/WebSocket through Tauri IPC or direct; proxy target via native IPC | Local operator panel, offline-capable engineering station |

Both targets use the same domain contracts: stores, services, RPC adapters, and the controller interface. The deployment difference is the transport mediation (SvelteKit proxy vs Tauri IPC) and packaging, not the domain layer. A feature implemented against the domain contracts works in both targets.

Tauri packages the web UI into a native shell. The desktop binary can select the controller target through Tauri-native IPC, storing the target in the native config rather than an HTTP-only cookie. The domain layer is unaware of the difference; `connectionStore` owns the session regardless of transport mediation.

## 3. Controller session

`connectionStore` owns the controller session lifecycle:

```text
DISCONNECTED → CONNECTING → CONNECTED → HEARTBEAT_FAIL
     ↑              │            │            │
     └──────────────┴────────────┴────────────┘
              (user disconnect / retry)
```

- **Connect** — `initConnection(address, port)` establishes the session, negotiates capabilities, and starts the heartbeat.
- **Heartbeat** — a fast control-link ping (~500 ms target) detects degradation. The current baseline uses a 5 s version-check ping; the target adds a faster heartbeat where the controller protocol supports it.
- **Degraded** — after more than two missed heartbeats, the link is marked degraded. New jog commands are inhibited; active jog leases are released. Telemetry remains visible with stale age.
- **Reconnect** — on heartbeat recovery or user retry, the session re-establishes, telemetry resubscribes, and configuration reloads if the revision changed.
- **Disconnect** — explicit user action or session loss; all controller-scoped stores reset.

The 35-second master timeout remains a separate catastrophic circuit breaker for stuck operations (see [03-command-lifecycle.md](./03-command-lifecycle.md) §8). The fast heartbeat handles transient link loss; the master timeout handles a stuck controller.

Session re-establishment on controller restart or HMI restart is an explicit reinitialization: connect, load configuration, initialize stores, start telemetry. The HMI does not silently resume a stale session.

## 4. Proxy and gateway boundary

The SvelteKit proxy (browser) or Tauri IPC (desktop) mediates frontend↔controller communication:

**Network isolation** — the browser reaches the controller through a controlled access point. CORS and network policy are handled at the proxy. The controller can be on a different network segment; the proxy is the single point of access.

**Target configuration** — controller address and port are stored in HTTP-only cookies (browser) or native config (Tauri), persisting across sessions without JavaScript access. The current route `/api/config/server` is proxy-target configuration; the target name `/api/proxy/target` makes the distinction from robot configuration explicit. Validation rules: address must be a valid hostname or IP; port must be 1–65535; SSRF protection validates addresses.

**Request coordination** — the controller processes commands serially. The proxy maintains a FIFO queue, serializing operations and preventing race conditions. GET requests use a 250 ms timeout (fast status queries); POST operations use a 30 s timeout (slow mechanical operations). Timed-out requests return appropriate error codes. The queue is transparent to the frontend; the HMI sees standard RPC calls.

**Error translation** — backend errors map to HTTP status codes and then to `DomainError`:

| Condition | HTTP status | DomainError source |
| --- | --- | --- |
| Server busy (another POST in progress) | 503 | `transport` (retryable) |
| Request timeout (GET > 250 ms) | 408 | `timeout` |
| Operation timeout (POST > 30 s) | 408 | `timeout` |
| Proxy error (network failure to backend) | 500 | `transport` |
| Invalid config | 400 | `validation` |
| Parse error | 500 | `transport` |

## 5. Network and security model

The security model assumes a trusted internal network for the baseline deployment:

- **HTTP-only cookies** prevent XSS from stealing proxy target configuration.
- **SSRF protection** validates controller addresses against internal patterns.
- **No authentication tokens** in the baseline; the controller assumes a trusted network. The proxy does not modify requests; the backend enforces permissions.
- **Input validation** at the proxy: address, port, and header sanitization.
- **Network isolation** — the frontend cannot directly access the backend; the proxy is the single access point.

For internet-facing or multi-tenant deployments, the gateway adds:

- Authentication and authorization (operator identity, role mapping).
- TLS/certificate handling.
- Network zones and conduits.
- Audit events and retention.
- Rate limiting and write authorization.

IEC 62443 compliance is product- and deployment-specific. The architecture supports the controls (identity, audit, least privilege, network segmentation); certification depends on the deployed configuration and evidence.

## 6. Multi-workcell connectivity

A controller manages one or a small number of workcells. The HMI scopes telemetry, commands, and configuration by `workcellId` (see [08-workcell-domain.md](./08-workcell-domain.md)):

- The session negotiates the workcell count at connect.
- `TelemetryService` maintains per-scope subscriptions or a single subscription with workcell-scoped fan-out.
- `connectionStore` tracks per-workcell health; a stale workcell does not mark the entire session degraded.
- The HMI presents a workcell selector when multiple are configured; the active workcell drives the 3D view, jog panel, and status displays.
- Commands carry `workcellId`; the controller validates scope and rejects cross-workcell commands.

Multi-workcell is a robot-centric scope, not a plant hierarchy. A controller coordinating a few workcells is within scope; plant-wide fleet management integrates through the gateway.

## 7. Simulation versus live mode

The controller reports its mode: `live`, `simulation`, or `fault`. The HMI displays the mode prominently and adapts behavior:

| Mode | Telemetry source | Command execution | HMI behavior |
| --- | --- | --- | --- |
| `live` | Controller hardware | Physical execution | Full operation; safety guards active |
| `simulation` | Sample/simulated data | Simulated execution | Full operation against digital twin; no physical effect |
| `fault` | Last known state | Inhibited | Degraded display; commands rejected; operator investigates |

Simulation mode generates sample position data fed through the same pipeline as live: `TelemetryService` → `telemetryStore` → render buffer + reactive path. The visualization pipeline is source-agnostic; it receives `RobotPosition` objects and computes orientations regardless of origin. This enables the full HMI workflow — jog, 3D, scripting preview, configuration editing — against a digital twin without hardware.

The mode is explicit and visible. Stale, degraded, and disconnected states are surfaced rather than presented as current truth.

## 8. External HMI and plant integration

Plant-level supervision integrates through a versioned controller gateway. The gateway exposes a narrow, normalized contract:

### Read-only state

```text
controller.identity
controller.version
controller.mode                 # live | simulation | fault
controller.connection
robot.model
robot.position.world
robot.position.axis
robot.servo
robot.alarm.active
robot.alarm.code
ethercat.state
ethercat.devices.summary
command.last
```

Every telemetry item carries a timestamp or sequence number, source, quality/staleness indicator, and units where relevant.

### Commands

```text
POST /commands/move
POST /commands/jog
POST /commands/servo
POST /commands/stop
POST /commands/ethercat/coe-read
POST /commands/ethercat/coe-write
GET  /commands/{command_id}
```

The command response identifies `command_id`, state (accepted/running/completed/cancelled/failed), structured error code and detail, requested and effective values, and authorization/audit context.

The gateway preserves command identity and lifecycle, prevents duplicate commands on reconnect, rate-limits writes, logs operator identity, exposes health and version, distinguishes simulation from live, and surfaces stale telemetry. External HMIs consume normalized values; they do not need to understand every internal CoE object or the controller's POST-and-poll implementation.

## 9. Vendor integration patterns

Vendor platforms integrate through an adapter that translates between the vendor's data model and the Adeeb gateway namespace:

```text
Vendor HMI / platform
  -> vendor adapter (ctrlX app, TwinCAT service, OPC UA gateway, ...)
    -> Adeeb controller gateway
      -> Adeeb controller
        -> EtherCAT -> drives and I/O
```

| Vendor platform | Integration approach |
| --- | --- |
| Bosch Rexroth ctrlX OS | Adeeb adapter as ctrlX app or adjacent service; map to versioned Data Layer namespace; ctrlX HMI consumes nodes |
| Beckhoff TwinCAT HMI | TwinCAT HMI server or integration service → Adeeb gateway; map only required variables/commands; preserve command acks and stale-data indicators |
| CODESYS WebVisu | CODESYS owns cell sequence/interlocks; Adeeb owns robot kinematics/motion; validated high-level requests; explicit timeout/fault states |
| WebIQ / general web HMI | OPC UA or deliberate gateway namespace for normal plant data; CoE writes behind restricted service operations |
| voraus.core | Validate target release API/subscription model; Adeeb remains authoritative motion service unless solver is ported and validated |
| Wandelbots NOVA | svui scripting Worker → Adeeb/NOVA integration gateway → authenticated NOVA API; gateway enforces scopes and audit |

The adapter translates vendor variables to a stable Adeeb namespace, preserves command IDs and completion/error states, prevents duplicate commands on reconnect, rate-limits writes, logs operator identity, exposes health and version, distinguishes simulation from live, and makes stale telemetry visible.

`svui` remains available on a service laptop or local engineering station when technicians need the 3D view, full configuration editor, scripts, or low-level diagnostics. The plant HMI supervises the cell; `svui` is the robot-specific engineering tool.

## 10. Integration patterns

Three deployment patterns cover the integration space:

**Pattern A — svui as local robot HMI**

```text
Operator → svui (browser or Tauri) → authenticated HTTP/RPC → Adeeb controller → EtherCAT → drives/I/O
```

Use for commissioning, service, robot-specific operation, and simulation. The controller is on the machine-side network; the API is explicit about command state, timeouts, alarms, and authorization.

**Pattern B — plant HMI plus Adeeb service**

```text
Plant HMI / SCADA / Node-RED → OPC UA / REST / MQTT / vendor gateway → Adeeb gateway → controller → EtherCAT
```

The plant HMI consumes normalized values (`robot.state`, `robot.position`, `robot.alarm`, `cycle.count`, `command.status`). `svui` remains available for engineering and service.

**Pattern C — vendor platform as supervisory host**

```text
Vendor platform (ctrlX / TwinCAT IPC) → hosts or proxies Adeeb API → Adeeb gateway → controller
```

Prefer same-origin or controller-side gateway communication where it simplifies authentication and CORS. A reverse proxy is an integration convenience, not a security architecture; network segmentation is preserved.

## 11. Gateway responsibilities

The integration gateway is the controlled boundary between the controller and external clients:

- **Translate** vendor variables to a stable Adeeb namespace.
- **Preserve** command identity, lifecycle, and completion/error states.
- **Prevent** duplicate commands on reconnect through idempotency keys.
- **Rate-limit** writes and log operator identity.
- **Expose** health, version, and capability information.
- **Distinguish** simulation from live hardware.
- **Surface** stale telemetry rather than presenting it as current.
- **Restrict** CoE writes to authorized service operations, not generic plant-wide variables.
- **Audit** user, command, target, result, and timestamp.

The gateway is a narrow, authenticated, versioned API. The controller and safety system remain authoritative; the gateway mediates access without becoming a second source of truth.

## 12. Cross-references

- [01-macro-architecture.md](./01-macro-architecture.md) — overview and index
- [02-rpc-api-architecture.md](./02-rpc-api-architecture.md) — RPC domains, proxy/gateway boundary, error model
- [03-command-lifecycle.md](./03-command-lifecycle.md) — command identity, reconnect, idempotency
- [04-telemetry-architecture.md](./04-telemetry-architecture.md) — telemetry transport, freshness, multi-workcell scoping
- [08-workcell-domain.md](./08-workcell-domain.md) — workcell scope, multi-workcell connectivity
- [10-scripting-and-jobs.md](./10-scripting-and-jobs.md) — gateway-mediated job hand-off, authorization
- [../industrial-hmi-comparison.md](../industrial-hmi-comparison.md) — vendor platform comparison and integration analysis
