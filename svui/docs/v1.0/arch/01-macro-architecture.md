
# Adeeb v1.0 Macro Architecture

**Status:** Accepted target architecture  
**Scope:** Adeeb Controller, controller RPC/API, and `svui` HMI  
**Date:** September 2026

This document is the architectural overview. Each subsystem is specified in a dedicated numbered chapter under `docs/v1.0/arch/`; the proposal map is defined in [00-front-matter.md](./00-front-matter.md).

## 1. Architectural position

Adeeb is a two-application control stack.

The **Controller** is the execution runtime. It owns motion, execution kinematics, EtherCAT/fieldbus communication, configuration authority, command lifecycle, and telemetry publication. It exposes an RPC surface for commands and telemetry. One controller manages one or a small number of workcells.

The **HMI (`svui`)** is the Svelte 5 / SvelteKit / Tauri operator and engineering client. It presents configuration, jogging, status, diagnostics, scripting, and 3D visualization. It submits bounded intent to the controller and renders controller-reported state.

The controller is the execution runtime; the HMI, simulation, diagnostics, and future integrations are clients of its public RPC contract. The HMI validates early for usability and previews trajectories; the controller revalidates every request against authoritative configuration, operating mode, limits, permissions, and hardware state.

Scope is robot-centric control and engineering. Plant-level supervision integrates through a versioned controller gateway exposing normalized state and bounded commands.

A physical safety system owns protective stop, safe torque-off, and emergency-stop hardware. The controller executes motion within that envelope and reports safety state; the HMI requests stop and displays result.

The architecture is a **dual-path reactive system**:

1. A **telemetry data plane** for continuous, latest-state observation, optimized for smooth rendering and low reactive churn.
2. A **command control plane** for explicit, ordered, auditable operations with deterministic lifecycle.

Both paths share identity, health, configuration revision, and observability conventions, with distinct execution semantics.

## 2. Architecture objectives

- **RPC/API layer** — a typed, versioned controller interface separating telemetry streaming from command RPC, with a compatibility adapter for the current POST-and-poll protocol.
- **Data layer** — domain-scoped stores (telemetry, device, config, workcell, command, connection, UI, viz) with isolated reactivity; high-rate updates leave static configuration trees untouched.
- **Store/service interaction** — services own side effects and orchestration; stores own reactive projections; components consume projections and emit typed intents. One owner per lifecycle concern.
- **Configuration lifecycle** — controller-authoritative config with local drafts, schema validation, revision tracking, and coordinated store reset on structural change.
- **Visualization** — stateless robot models fed by a latest-frame telemetry buffer; the render loop runs independently of Svelte reactivity and network cadence.
- **Modularity** — each domain (motion, jog, device, config, workcell, scripting, model) has a narrow interface and evolves independently.

## 3. System boundaries

```text
┌──────────────────────────────────────────────────────────────────────┐
│ HMI: svui (Svelte 5 / SvelteKit / Tauri)                             │
│                                                                      │
│ Presentation                                                         │
│  Jog · Status · Settings · Scripting · EtherCAT · 3D Visualization  │
│                                                                      │
│ Application/domain orchestration                                    │
│  Motion · Jog · Device · Config · Workcell · Scripting · Models     │
│                                                                      │
│ HMI data layer                                                      │
│  Telemetry · Device · Config · Workcell · Command · Connection · UI  │
│                                                                      │
│ RPC/API adapters and integration gateway                             │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ typed controller RPC contract
┌───────────────────────────────▼──────────────────────────────────────┐
│ Adeeb Controller                                                     │
│                                                                      │
│ RPC server · command executor · motion/kinematics · configuration   │
│ EtherCAT/fieldbus · telemetry publisher · diagnostics · simulation   │
│                                                                      │
│ One controller coordinates one or a small number of workcells.       │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
┌───────────────────────────────▼──────────────────────────────────────┐
│ Drives · robot · conveyors · sensors · I/O · workcell equipment     │
└──────────────────────────────────────────────────────────────────────┘

Independent safety authority:
  safety PLC / safety-rated motion functions / approved stop path
```

### Ownership

| Concern | Owner | HMI role |
| --- | --- | --- |
| Servo loop, fieldbus, execution limits | Controller + physical safety system | Request, observe, report |
| Command ordering and result | Controller (command executor) | Track lifecycle, suppress duplicates |
| Telemetry acquisition | HMI `TelemetryService` | Subscribe once per scope, fan out |
| High-frequency telemetry data | HMI `telemetryStore` | Read-only projections |
| Alarms, servo state, mode | Controller → HMI `deviceStore` | Gate affordances, display freshness |
| Persisted configuration | Controller → HMI `ConfigService` | Local draft, submit, reload, reset dependents |
| Robot visualization | HMI `roboVizStore` + renderer | Render projection; observed position lives in telemetry |
| UI layout and preferences | HMI UI store | Presentation only |
| Safety-rated stop | Physical safety system | HMI offers request; controller reports result |

## 4. Controller interface

The controller exposes two planes. Full contracts: [controller RPC/API](./02-rpc-api-architecture.md), [command lifecycle](./03-command-lifecycle.md), [telemetry](./04-telemetry-architecture.md).

**Telemetry plane** — controller-published observation stream (SSE/WebSocket preferred, instant-query polling fallback). One `TelemetryService` owns acquisition, sequencing, freshness, and fan-out. Stores consume normalized envelopes carrying controller timestamp, sequence, quality, and config revision.

**Command plane** — explicit RPC operations with stable identity, lifecycle, deadlines, and idempotency. The current `cmd_idx`/`done`/`rslt` protocol maps to this model through a compatibility adapter, so the HMI can adopt the target contract while the controller protocol evolves.

A fast control-link heartbeat marks the HMI link degraded after missed beats; the degraded state inhibits new jog commands and releases active jog leases. The 35-second master timeout remains a separate catastrophic circuit breaker for stuck operations.

## 5. HMI data layer

Domain stores isolate state by ownership and update profile. Full specification: [05-hmi-data-layer.md](./05-hmi-data-layer.md).

| Store | Responsibility | Update profile |
| --- | --- | --- |
| `telemetryStore` | Positions, poses, velocities, timestamps, quality | High frequency |
| `deviceStore` | Servo state, alarms, mode, controller/fieldbus health | Event/slow |
| `configStore` | Authoritative config, revision, validation state | Infrequent |
| `workcellStore` | Workcell runtime, conveyors, fixtures, cycles, frames | Event/motion step |
| `commandStore` | Active and recent command lifecycle records | Per command |
| `connectionStore` | Endpoint/session, heartbeat, reconnect state | Event |
| `runtimeStore` | Subscription ownership and lifecycle handles | Lifecycle |
| `uiStore` | Selected panel, dialogs, toolbar, preferences | User interaction |
| `roboVizStore` | Active model, scene projections, render lifecycle | Render lifecycle |

Stores hold reactive projections and typed actions. RPC mechanics and subscription lifecycle live in the service and transport layers. The existing `controllerStore` remains a compatibility facade during migration; new code depends on the narrowest domain store.

A structural configuration change is a lifecycle boundary: the HMI quiesces the affected scope, resets dependent stores, reinitializes models and subscriptions, and re-enables commands. Coordinated reset replaces hot-patching live reactive trees.

## 6. Service architecture

Services own business side effects and orchestration. Full specification: [06-service-architecture.md](./06-service-architecture.md).

| Service | Owns |
| --- | --- |
| `TelemetryService` | Controller observation feed: transport selection, sequencing, freshness, fan-out |
| `MotionService` | Command-oriented motion dispatch, lifecycle, stop requests |
| `JogService` | Manual-control specialization: guards, lease/queue, world vs physical normalization |
| `DeviceService` | Hardware lifecycle: fieldbus init/state, servo, alarms, I/O, recovery |
| `ConfigService` | Configuration I/O, validation, revision, authoritative reload, reset orchestration |
| Workcell services | Conveyor, fixture, frame, and cycle domain logic |
| `RobotLoader` | Model and asset factory, kinematics instantiation, disposal |
| `PyodideWorkerService` | Worker lifecycle for lint, dry-run, and preview |

Components invoke domain services and consume store projections. Transport clients and store mutation are service-layer responsibilities.

## 7. Configuration lifecycle

Configuration is controller-authoritative. The HMI edits local drafts, submits, and reloads the authoritative revision after commit. Structural changes trigger a coordinated reset of dependent stores and visualization. Full specification: [07-configuration-lifecycle.md](./07-configuration-lifecycle.md).

Reset scope is classified by change type: config-only, topology/mapping, model/kinematics, fieldbus, or session. Each scope has an explicit quiesce → reset → reinitialize → re-enable sequence.

## 8. Visualization

Robot models are stateless with respect to live position. A latest-frame telemetry buffer feeds the Three.js render loop independently of Svelte reactivity and network cadence. The model owns geometry and coordinate transforms; `telemetryStore` owns observed position; the controller owns execution kinematics. Full specification: [09-visualization-architecture.md](./09-visualization-architecture.md).

## 9. Workcell domain

A controller manages one or a few workcells. Conveyors, fixtures, frames, and cycles are scoped by `workcellId`. Conveyor drives are auxiliary axes; fixtures and containers are passive geometry. Workcell trajectory operations are group motion in different coordinate frames, dispatched through `MotionService`. Full specification: [08-workcell-domain.md](./08-workcell-domain.md).

## 10. Scripting and jobs

Pyodide runs in a Web Worker for editing, syntax validation, dry-run, and trajectory preview. Production execution is a controller-side job carrying a manifest with capabilities, duration limit, motion envelope, configuration revision, result, and audit context. Worker termination is local cancellation; accepted controller jobs have an independent cancellation contract. Full specification: [10-scripting-and-jobs.md](./10-scripting-and-jobs.md).

## 11. Integration and deployment

The HMI ships as a browser application and a Tauri desktop binary over the same domain contracts. Plant and vendor integration uses a versioned controller gateway exposing normalized state and bounded commands. Full specification: [11-integration-and-deployment.md](./11-integration-and-deployment.md).

## 12. Module layout

```text
src/lib/
├── api/
│   ├── client.ts
│   ├── types/
│   ├── telemetry.api.ts
│   ├── motion.api.ts
│   ├── control.api.ts
│   ├── config.api.ts
│   ├── workcell.api.ts
│   └── system.api.ts
├── domain/
│   ├── commands/
│   ├── telemetry/
│   ├── device/
│   ├── config/
│   ├── workcell/
│   ├── visualization/
│   └── scripting/
├── services/
│   ├── telemetry.service.ts
│   ├── motion.service.ts
│   ├── jog.service.ts
│   ├── device.service.ts
│   ├── config.service.ts
│   ├── workcell/
│   ├── robotLoader.service.ts
│   └── pyodideWorker.service.ts
├── stores/
│   ├── telemetry.svelte.ts
│   ├── device.svelte.ts
│   ├── config.svelte.ts
│   ├── workcell.svelte.ts
│   ├── command.svelte.ts
│   ├── connection.svelte.ts
│   ├── ui.svelte.ts
│   └── roboViz/
└── components/
    ├── panels/
    ├── config_dialogs/
    └── viz3d/
```

This is a dependency model. Transport sits below services; stores hold projections without RPC mechanics; presentation creates no hidden side effects; each lifecycle has one owner.

## 13. Migration direction

1. **One source of truth** — consolidate duplicate status stores and polling loops; make telemetry ownership explicit.
2. **Split RPC adapters** — extract telemetry, motion, control, config, workcell, and system API modules; retain `server.ts` compatibility exports.
3. **Separate domains** — introduce telemetry, device, config, workcell, and command stores; add `ConfigService`; refocus `SystemService` as `DeviceService`.
4. **Formalize controller RPC** — preserve legacy polling through an adapter while introducing command identity, lifecycle, revisions, capabilities, and telemetry envelopes.
5. **Configuration reset lifecycle** — classify structural changes, quiesce scopes, reset stores, dispose/reload models, re-establish subscriptions.
6. **Decouple rendering** — add the latest-frame buffer and thresholded reactive publication; keep the render loop independent of the component tree.
7. **Harden scripting and integration** — define controller-side jobs, authorization, audit data, and the integration gateway namespace.

## 14. Sources

- [Current system architecture](../../architecture/architecture.md)
- [State management](../../architecture/state-management.md)
- [State machines](../../architecture/state-machines.md)
- [Service architecture](../../architecture/service-architecture.md)
- [API routing](../../architecture/api-routing-architecture.md)
- [3D visualization pipeline](../../architecture/3d-visualization-pipeline.md)
- [Robot model system](../../architecture/robot-model-system.md)
- [Logging architecture](../../architecture/logging-architecture.md)
- [v1.0 proposal](../proposal_v1.0.md)
- [v1.0 architectural clarifications](../architectural_clarifications.md)
- [v1.0 jogging architecture](../jogging.md)
- [v1.0 migration plan](../recommended_steps.md)
- [Industrial HMI boundary](../industrial-hmi-comparison.md)
- [Strategic analysis](../strategic_analysis.md)
- [Telemetry types](../../reference/telemetry-types.md)
- [Store APIs](../../reference/store-apis.md)
- [Server API](../../reference/server-api.md)
- [Interval config](../../reference/interval-config.md)
- [Pyodide worker protocol](../../reference/pyodide-protocol.md)

The current repository uses a Python/FastAPI HTTP controller boundary and POST-and-poll operations. Stream telemetry, richer RPC envelopes, and the reset lifecycle described here are target v1.0 decisions, introducible behind compatibility adapters without coupling the HMI to a particular transport.
