
# Architecture Decisions

**Status:** Accepted target architecture  
**Parent:** [01-macro-architecture.md](./01-macro-architecture.md)  
**Date:** September 2026

This document records the major v1.0 architecture decisions as ADRs. Each decision is self-contained: context, decision, rationale, and consequences. The macro architecture and detailed subsystem documents reference these ADRs for design rationale.

---

### ADR-001: Dual-path controller interface

**Status:** Accepted

**Context:** The current architecture polls `GET /endpoint/{cmd_idx}` every 50 ms for command completion and separately polls `getStatusInst()` for telemetry. This mixes transactional intent (set axis target) with observational telemetry (current joint angle) on the same HTTP request/response path, creating header overhead, variable jitter, and coupled timing. High-rate telemetry and ordered command execution have different delivery semantics: telemetry is latest-state observation where intermediate frames may be coalesced; commands are ordered operations where every transition matters.

**Decision:** Separate the controller interface into two planes sharing identity, health, and revision conventions: a **telemetry data plane** for continuous, latest-state observation, and a **command control plane** for explicit, ordered, auditable operations. The telemetry plane prefers a controller-published stream (SSE or WebSocket) with instant-query polling as fallback. The command plane uses request/response RPC with stable command identity, lifecycle states, deadlines, and idempotency.

**Rationale:** Different data classes warrant different delivery semantics. Telemetry is observational and tolerates coalescing; commands are transactional and require ordered lifecycle tracking. Separating the planes lets each evolve independently: telemetry transport can switch from polling to stream without changing command semantics, and command lifecycle can be formalized without touching telemetry delivery. Shared conventions (controllerId, workcellId, configRevision, sequence/timestamp) keep the planes coherent.

**Consequences:** `TelemetryService` and the command orchestration layer evolve independently. Transport is replaceable behind adapters; stores and components consume normalized envelopes regardless of plane. The legacy POST-and-poll protocol is bridged by a compatibility adapter (ADR-006) until the controller exposes native command resources and a telemetry stream. Detailed specification: [04-telemetry-architecture.md](./04-telemetry-architecture.md), [03-command-lifecycle.md](./03-command-lifecycle.md), [02-rpc-api-architecture.md](./02-rpc-api-architecture.md).

---

### ADR-002: Controller-authoritative configuration with coordinated reset

**Status:** Accepted

**Context:** The current implementation eagerly mutates the in-memory Svelte store when editing configuration parameters (`store.updateAxis(data)`). This produces false confirmation (the UI shows a new value before the controller accepts it), state drift (the controller normalizes values and the UI is out of sync), and dirty-state pollution (cancel/reset is error-prone after in-memory mutation). Hot-patching live reactive trees when configuration changes structurally (axis count, group topology, model selection) is complex and error-prone.

**Decision:** Configuration is controller-authoritative. The HMI edits local drafts, submits to the controller, and reloads the authoritative revision after commit. Structural changes trigger a **coordinated reset** of dependent stores: quiesce command submission, stop telemetry/device subscriptions, clear stale projections, dispose affected robot models, activate the new configuration, recreate scoped stores and view models, reconnect subscriptions, re-enable commands. Reset scope is classified by change type (config-only, topology/mapping, model/kinematics, fieldbus, session). Hot-patching live reactive trees is out of scope for v1.0.

**Rationale:** The controller owns validation, normalization, activation, and revision. A clean reset is simpler to reason about, test, and debug than incremental morphing of live reactive trees. Structural changes are infrequent (configuration activation, not per-frame), so the cost of a full reset is acceptable. The operator expects a configuration change to take effect atomically; a visible reinitialization matches that expectation. Classification lets non-structural changes (labels, limits) update in place without a full reset.

**Consequences:** Configuration activation is an observable lifecycle event with explicit reset scope. Stores expose `reset()`/`clear()` actions. `ConfigService` classifies changes and orchestrates the reset sequence. No hidden partial-state drift between old and new topology. The jog panel, 3D view, and configuration forms derive from the refreshed store rather than eagerly mutated state. Detailed specification: [07-configuration-lifecycle.md](./07-configuration-lifecycle.md).

---

### ADR-003: Domain-scoped stores over composite facade

**Status:** Accepted

**Context:** The current `controllerStore` is a composite facade over twelve sub-stores (config, axis, group, camera, conveyor, container, part, cycle, ethercat, ethernet, status, validation) with 50+ methods. Components that only need a joint position slider or an alarm badge depend on the entire configuration store. This causes overly broad reactive updates, blurred boundaries where runtime components call config methods, and difficulty refactoring a single sub-domain.

**Decision:** Isolate state into domain-scoped stores: `telemetryStore`, `deviceStore`, `configStore`, `workcellStore`, `commandStore`, `connectionStore`, `runtimeStore`, `uiStore`, `roboVizStore`. Each store owns a distinct data domain with its own update profile, mutability rules, and consumers. `controllerStore` remains as a thin compatibility facade during migration; new code depends on the narrowest domain store. `controllerStatus` remains as a pure-data compatibility projection.

**Rationale:** Reactive isolation: high-rate telemetry updates leave static configuration trees untouched. Narrow dependencies improve testability and make each domain independently refactorable. The facade preserves backward compatibility during migration without forcing a big-bang rewrite. Domain scoping matches the service decomposition (ADR-009) and the controller RPC domains (ADR-011).

**Consequences:** New code imports the narrowest store. Derived view models select only required fields, so a component reading axis positions does not re-render when an unrelated alarm changes. The facade is removable after all consumers migrate. `controllerStatus` is reduced to a derivation layer or removed as `telemetryStore` and `deviceStore` absorb its responsibilities. Detailed specification: [05-hmi-data-layer.md](./05-hmi-data-layer.md).

---

### ADR-004: Stateless robot models with latest-frame render decoupling

**Status:** Accepted

**Context:** Passing high-frequency joint telemetry directly into reactive Svelte stores triggers continuous rune invalidations and DOM micro-recalculations. The current architecture gates Viz3D redraws on `positionUpdatedAt` (set by the 200 ms position timer), coupling the render cadence to the polling interval. The 3D view needs smooth updates at display rate (60 FPS) while the operator-visible UI needs updates only for meaningful changes.

**Decision:** Robot models are stateless with respect to live position: the model owns geometry, coordinate transforms, and display kinematics; `telemetryStore` owns observed position; the controller owns execution kinematics. A **latest-frame buffer** (Float64Array or immutable frame object) holds the newest valid telemetry frame. The Three.js `requestAnimationFrame` loop samples the buffer at display cadence, independently of Svelte reactivity and network delivery. Kinematics compute only when the sampled pose changes. The Svelte reactive path receives **thresholded publication**: operator-visible changes (alarm transitions, servo changes, command progress, stale state, meaningful position deltas, bounded chart samples) rather than every encoder sample.

**Rationale:** The render loop samples at display rate without forcing a Svelte component update per telemetry packet. Bypassing the DOM reconciliation path for 3D updates preserves UI responsiveness under high-rate telemetry. Stateless models are testable in isolation, allow multiple models to share position data, and simplify model switching. Thresholded publication keeps the reactive path proportional to operator-visible change, not network cadence.

**Consequences:** The render loop is independent of network cadence and the Svelte component tree. `positionUpdatedAt` becomes an internal telemetry timestamp rather than a render trigger. Intermediate frames between renders are coalesced; the renderer always sees the latest valid frame. `SharedArrayBuffer` is an optional later optimization for zero-copy sharing, not a prerequisite. Explicit resource disposal on model switch/unmount prevents GPU memory leaks. Detailed specification: [09-visualization-architecture.md](./09-visualization-architecture.md), [04-telemetry-architecture.md](./04-telemetry-architecture.md).

---

### ADR-005: Pyodide for preview only; controller-side job execution

**Status:** Accepted

**Context:** The current implementation runs Python scripts in a Pyodide Web Worker for interactive editing and execution. The Worker provides isolation and hard cancellation via `terminate()`, but it is a browser sandbox: it has no direct controller access, cannot enforce CPU/memory/network quotas, does not revoke a command already sent to the controller, and does not provide deterministic timing. Production execution needs authorization, audit, resource limits, and deterministic kinematics.

**Decision:** Pyodide in the Web Worker owns **editing, linting, syntax validation, dry-run, and trajectory preview**. The Worker executes against mock kinematic classes and draws predicted 3D waypoints. Production execution is a **controller-side job** carrying a manifest: job ID, author, digest, requested capabilities, max duration, motion envelope, config revision, trajectory or sanitized script. The controller validates the manifest, authorizes it, executes it deterministically, reports status and telemetry, and records an audit entry. Worker termination cancels local analysis; an accepted controller job has an independent cancellation contract through the job RPC.

**Rationale:** The Worker is a staging area for interactive development; the controller is the execution authority for deterministic, authorized, audited operation. The same kinematics crate compiles to WASM (browser staging) and native (controller execution), providing sim-to-real parity: a trajectory validated in the digital twin matches the physical controller. Separating preview from execution lets the Worker be terminated freely without affecting controller operations, and lets the controller enforce capabilities, envelope, and duration that the browser cannot.

**Consequences:** The scripting panel offers interactive editing and preview; production scripts become controller jobs with manifests. Worker termination is local cancellation only. Job cancellation goes through `POST /jobs/{jobId}/cancel`. The gateway mediates the hand-off, enforcing scopes and audit. Detailed specification: [10-scripting-and-jobs.md](./10-scripting-and-jobs.md).

---

### ADR-006: Compatibility adapter for legacy POST-and-poll

**Status:** Accepted

**Context:** The current controller uses a POST-and-poll protocol: `POST /endpoint` with `{ cmd_idx, ...payload }` returns `{ done: false }`, then `GET /endpoint/{cmd_idx}` polls every 50 ms until `{ done: true, rslt: 0 }`, with a 35-second master timeout. `BaseApi.reqAndWait()` implements this. The target architecture (ADR-001) uses stream telemetry and command-resource RPC with stable identity and lifecycle states. The controller protocol will evolve, but the HMI cannot wait for the full native contract before adopting the target domain model.

**Decision:** Isolate legacy wire semantics in a **controller adapter**. The adapter maps `cmd_idx` → controller operation identity, `{ done: false }` → `accepted`/`executing`, `{ done: true, rslt: 0 }` → `completed`, `rslt != 0` → `failed` (structured error), max poll attempts → `timed_out`, master timeout → circuit breaker. The HMI-generated `commandId` and `idempotencyKey` are carried alongside `cmd_idx`. `server.ts` re-exports modular API clients as a compatibility facade. The adapter is the single location where `cmd_idx`, `done`, and `rslt` are interpreted.

**Rationale:** The HMI adopts the target command lifecycle and domain model immediately, while the controller protocol evolves at its own pace. The adapter bridges the gap without coupling domain services or stores to legacy wire semantics. When the controller exposes native command resources (`POST /commands/{kind}`, `GET /commands/{commandId}`), the adapter is removed and API modules call the native contract directly. The facade preserves backward compatibility for existing callers during migration.

**Consequences:** `server.ts` becomes a compatibility facade over modular API clients (telemetry, motion, control, config, workcell, system). The facade is removable after all consumers import domain modules. The adapter is removable when the controller exposes native command resources. Legacy polling behavior is preserved during migration; the target lifecycle is available immediately. Detailed specification: [02-rpc-api-architecture.md](./02-rpc-api-architecture.md) §5, [03-command-lifecycle.md](./03-command-lifecycle.md) §13.

---

### ADR-007: Workcell scoping by workcellId

**Status:** Accepted

**Context:** A controller may manage one or a small number of workcells. Telemetry, commands, and configuration need consistent scoping to prevent cross-workcell state confusion. The current architecture has an implicit single-workcell assumption. Conveyors and fixtures have different physical semantics: conveyors are auxiliary drives with jog capability; fixtures are passive geometry with no actuators. The jog panel currently risks coupling to container configuration.

**Decision:** Scope telemetry, commands, and runtime state by `workcellId`. The telemetry envelope and command request carry `workcellId`. `TelemetryService` maintains per-scope subscriptions or a single subscription with workcell-scoped fan-out. `telemetryStore` and `workcellStore` hold per-workcell projections; the active workcell selection drives the 3D view and jog panel. Conveyor drives are auxiliary joggable axes; fixtures and containers are passive geometry. The jog panel and `JogService` have **zero container coupling** — they interact with robot axes and conveyor axes only. Workcell trajectory operations (conveyor-frame and fixture-frame motion) are dispatched through `MotionService`.

**Rationale:** Consistent scoping prevents cross-workcell state confusion and matches the controller's capability to manage multiple workcells. Separating conveyor drives (actuators, joggable) from fixtures (passive geometry, not joggable) reflects the physical reality and keeps the jog boundary clean. Dispatching workcell trajectory operations through `MotionService` unifies motion command lifecycle while preserving domain-specific calibration and state logic in workcell services.

**Consequences:** The HMI presents workcell selection when multiple are configured. Sequence and freshness tracking is per-scope; a stale workcell does not mark the entire feed stale. `JogService` never imports container/fixture services. Workcell trajectory operations share the command lifecycle with other motion. Detailed specification: [08-workcell-domain.md](./08-workcell-domain.md).

---

### ADR-008: Physical safety system separation

**Status:** Accepted

**Context:** The HMI and controller are software components. Safety-rated functions (protective stop, safe torque-off, emergency stop) require an independent authority that remains safe if the software stack fails, disconnects, or is compromised. The HMI has an emergency-stop button; the controller executes motion; a physical safety system supervises.

**Decision:** A **physical safety system** (safety PLC, safety-rated motion functions, approved stop path) owns protective stop, safe torque-off, and emergency-stop hardware. The controller executes motion within that envelope and reports safety state. The HMI requests stop and displays result. The HMI emergency-stop control is an operator request into the approved stop path; the controller validates and executes; the physical safety system independently enforces the safe state. The controller and safety system handle loss of HMI communication independently; HMI link health controls HMI behavior only.

**Rationale:** Safety authority must be independent of the software stack that could fail. The controller and HMI must remain safe if the HMI closes, disconnects, restarts, or presents stale state. Separating the safety authority from the execution authority (controller) and the presentation authority (HMI) gives three distinct layers with clear ownership. The HMI can request and display; the controller executes within the envelope; the safety system enforces the safe state.

**Consequences:** The HMI E-stop is an operator request, not a safety-rated function. The controller reports safety state; the HMI displays it. Degraded link inhibits HMI commands but the controller and safety system handle communication loss independently. Safety terms are precise: "safety-rated", "protective stop", "safe state", "functional safety", and "emergency stop" are used only where the behavior and authority are defined. Detailed specification: [01-macro-architecture.md](./01-macro-architecture.md) §1, [11-integration-and-deployment.md](./11-integration-and-deployment.md).

---

### ADR-009: Service-owned side effects, store-owned projections

**Status:** Accepted

**Context:** The current architecture has components calling services directly (bypassing store state management), stores calling APIs directly (mixing reactive state with transport), and services with inconsistent error handling. This creates state inconsistencies, duplicated logic, and difficulty testing. The four-layer architecture (components → stores → services → API) is documented but not consistently enforced.

**Decision:** **Services own side effects and orchestration**: validation, RPC calls, retries, cancellation, timeout, subscription, reset, and state transitions. **Stores own reactive projections**: state, derived values, freshness/revision/error metadata, typed update actions. **Components consume projections and emit typed intents**: render store data, own local drafts and transient interaction state, call domain services for user actions. Stores contain no intervals and no HTTP calls. Components invoke domain services or feature facades; transport clients and store mutation are service-layer responsibilities.

**Rationale:** Single owner per lifecycle concern. Services are testable in isolation against mock API modules. Stores are the single reactive source of truth. Components remain presentation-focused. The dependency direction is strict and one-way: components → services → API → transport; services → stores. This prevents circular dependencies and makes each layer independently refactorable.

**Consequences:** Components call services and read stores; they do not call transport clients or mutate stores directly. Services update stores through typed actions. Stores expose getters, derived projections, and reset/clear actions. Three-tier error handling: service translates API errors to `DomainError`, store holds error state, component displays and offers recovery. Detailed specification: [06-service-architecture.md](./06-service-architecture.md), [05-hmi-data-layer.md](./05-hmi-data-layer.md).

---

### ADR-010: Fast control-link watchdog with retained master timeout

**Status:** Accepted

**Context:** The current architecture has a 5-second connection heartbeat (version check) and a 35-second master timeout circuit breaker. The master timeout is a catastrophic breaker for stuck backends; it is too slow for jog safety. An operator holding a jog button needs sub-second detection of link degradation to release the jog and prevent runaway motion into an unresponsive controller.

**Decision:** Add a **fast control-link heartbeat** (~500 ms cadence) as the primary jog-safety signal. After more than two missed heartbeats, the link is marked degraded: new jog commands are inhibited, active jog leases are released, and telemetry is displayed with stale age. The **35-second master timeout is retained** as a separate catastrophic circuit breaker for stuck operations, entering `SERVER_DISABLED` and requiring explicit operator reset. The two mechanisms are independent: the heartbeat handles transient link loss; the master timeout handles a stuck controller.

**Rationale:** Jog safety needs sub-second detection; the master timeout's 35-second window is appropriate for detecting a stuck backend but too slow for manual jog protection. Two distinct failure modes warrant two distinct mechanisms. The heartbeat is a client-side availability and command-inhibition signal; the controller and physical safety system independently handle communication loss (ADR-008). The master timeout prevents cascading failures and forces investigation of a stuck controller.

**Consequences:** `connectionStore` tracks the fast heartbeat. `JogService` releases leases on degradation. The degraded state is visible to the operator with stale age. The master timeout `SERVER_DISABLED` state requires explicit `resetServerState()`. Detailed specification: [03-command-lifecycle.md](./03-command-lifecycle.md) §8, §12; [11-integration-and-deployment.md](./11-integration-and-deployment.md) §3.

---

### ADR-011: Modular RPC/API clients over monolithic server.ts

**Status:** Accepted

**Context:** The current `src/lib/api/server.ts` is an 800+ line monolith mixing 50 Hz position polling, YAML configuration serialization, EtherCAT CoE mailbox transactions, and servo power switching. A single file owns unrelated domains, making it difficult to test, refactor, or evolve transport for one domain without touching others.

**Decision:** Split the transport layer into **modular API clients** by controller RPC domain: `client.ts` (session, base URL, auth, timeouts), `types/` (DTOs, envelopes, errors, capabilities), `telemetry.api.ts`, `motion.api.ts`, `control.api.ts`, `config.api.ts`, `workcell.api.ts`, `system.api.ts`. `server.ts` re-exports the modules as a compatibility facade during migration. Each module exposes typed methods in domain terms and keeps wire compatibility at the edge. Dependency rules: components → services/stores; stores → domain types; services → API interfaces; API modules → client + DTOs; client imports no stores or services; legacy `cmd_idx`/`done`/`rslt` mapping is isolated in the controller adapter.

**Rationale:** Domain separation matches the controller RPC domains (ADR-001) and the service decomposition (ADR-009). Each module evolves independently: telemetry transport can switch to stream without touching motion; config API can add revisioning without touching control. Testability improves: services are tested against mock API modules. The facade preserves backward compatibility during migration.

**Consequences:** `server.ts` becomes a compatibility facade, removable after all consumers import domain modules. Dependency rules are enforced: components do not import raw clients; stores do not import HTTP modules; the client does not import stores. The legacy adapter (ADR-006) is isolated. Detailed specification: [02-rpc-api-architecture.md](./02-rpc-api-architecture.md) §6, §7.

---

### ADR-012: Browser and Tauri deployment over same domain contracts

**Status:** Accepted

**Context:** The HMI ships as a browser application (SvelteKit SPA) and a Tauri desktop binary (Windows, macOS, Linux). Plant and vendor integration requires external HMIs to consume controller state and commands. The deployment targets and integration clients need consistent contracts without duplicating domain logic.

**Decision:** Both deployment targets use the **same domain contracts**: stores, services, RPC adapters, and the controller interface. The deployment difference is transport mediation (SvelteKit proxy vs Tauri IPC) and packaging, not the domain layer. Plant and vendor integration uses a **versioned controller gateway** exposing normalized read-only state (`controller.identity/version/mode/connection`, `robot.model/position/servo/alarm`, `ethercat.state`, `command.last`) and bounded commands (`POST /commands/move|jog|servo|stop|ethercat/coe-read|coe-write`, `GET /commands/{command_id}`). The gateway preserves command identity and lifecycle, prevents duplicates on reconnect, rate-limits writes, logs operator identity, distinguishes simulation from live, and surfaces stale telemetry. Vendor adapters translate to the stable Adeeb namespace.

**Rationale:** A single codebase with consistent domain contracts gives deployment flexibility without duplication. The gateway isolates external clients from HMI internals and low-level EtherCAT operations, exposing a narrow authenticated API. `svui` remains the robot-specific engineering tool (3D view, full configuration editor, scripts, low-level diagnostics); the plant HMI supervises the cell. The gateway is the integration boundary; the controller and safety system remain authoritative.

**Consequences:** The proxy target configuration route is clarified (`/api/config/server` → `/api/proxy/target`). Tauri-native IPC is an option for desktop target selection. The gateway is the single integration point for external HMIs and vendor platforms. `svui` and plant HMIs can coexist: Pattern A (svui as local robot HMI), Pattern B (plant HMI plus Adeeb service), Pattern C (vendor platform as supervisory host). Detailed specification: [11-integration-and-deployment.md](./11-integration-and-deployment.md).

---

## Cross-references

- [01-macro-architecture.md](./01-macro-architecture.md) — overview and index
- [02-rpc-api-architecture.md](./02-rpc-api-architecture.md) — ADR-001, ADR-006, ADR-011
- [03-command-lifecycle.md](./03-command-lifecycle.md) — ADR-001, ADR-006, ADR-010
- [04-telemetry-architecture.md](./04-telemetry-architecture.md) — ADR-001, ADR-004
- [05-hmi-data-layer.md](./05-hmi-data-layer.md) — ADR-003, ADR-009
- [06-service-architecture.md](./06-service-architecture.md) — ADR-009
- [07-configuration-lifecycle.md](./07-configuration-lifecycle.md) — ADR-002
- [09-visualization-architecture.md](./09-visualization-architecture.md) — ADR-004
- [08-workcell-domain.md](./08-workcell-domain.md) — ADR-007
- [10-scripting-and-jobs.md](./10-scripting-and-jobs.md) — ADR-005
- [11-integration-and-deployment.md](./11-integration-and-deployment.md) — ADR-008, ADR-010, ADR-012
