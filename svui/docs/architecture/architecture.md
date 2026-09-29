# System Architecture

The Adeeb Robot Controller UI implements a four-layer architecture designed for clear separation of concerns, testability, and maintainability.

## Overview

```
┌─────────────────────────────────────────────────────────┐
│  Layer 1: Components (Svelte)                           │
│  UI panels: Jog, Viz3D, Settings, Scripting, etc.       │
└────────────────────────┬────────────────────────────────┘
                         │ dispatches actions
                         ▼
┌─────────────────────────────────────────────────────────┐
│  Layer 2: Stores (Svelte 5 runes)                       │
│  State management: system, controller, roboViz          │
└────────────────────────┬────────────────────────────────┘
                         │ calls business logic
                         ▼
┌─────────────────────────────────────────────────────────┐
│  Layer 3: Services (singletons)                         │
│  Business logic: MotionService, JogService, etc.        │
└────────────────────────┬────────────────────────────────┘
                         │ makes HTTP requests
                         ▼
┌─────────────────────────────────────────────────────────┐
│  Layer 4: API Layer                                     │
│  HTTP communication: BaseApi, ServerApi, apiStore       │
└────────────────────────┬────────────────────────────────┘
                         │ POST + GET polling
                         ▼
┌─────────────────────────────────────────────────────────┐
│  Backend: Python/FastAPI on 127.0.0.1:55000             │
└─────────────────────────────────────────────────────────┘
```

Each layer has a single responsibility. Components render UI and dispatch actions. Stores manage reactive state. Services contain business logic and orchestrate API calls. The API layer handles HTTP communication with the backend.

## Layer Architecture

The system separates UI rendering, state management, business logic, and HTTP communication into distinct layers:

**Layer 1: Components** handle UI rendering and user interaction. They read from stores and dispatch actions through services. Components contain no business logic.

Key panels: Jog, Viz3D, Settings, Scripting, ServerState, SysTray. See [Store APIs](../reference/store-apis.md) for data access patterns.

**Layer 2: Stores** manage all reactive state using Svelte 5 runes. Three top-level store hierarchies organize the domain:

- **System Store Hierarchy** — Composite over four sub-stores: `connection` (server connection state), `runtime` (tracking state and polling loop), `ui` (sidebar panel and viz toolbar visibility), `api` (request tracking and circuit breaker). See [State Management](state-management.md) for the reactive architecture.
- **Controller Store** — Composite facade over 12 sub-stores (config, axis, group, camera, conveyor, container, part, cycle, ethercat, ethernet, status, validation). The `status` sub-store is pure data that receives updates from `runtime`.
- **RoboViz Store** — 3D visualization state, delegates position tracking lifecycle to system/runtime

**Layer 3: Services** contain business logic and orchestrate API calls. They are stateless singletons that handle retries, validation, and error handling. Services bridge the UI and API layers.

Key services: MotionService, JogService, ConveyorService, ContainerService, SystemService, PyodideWorkerService, RobotLoader.

**Layer 4: API Layer** handles HTTP communication with the backend using a POST+GET polling pattern. It provides request tracking, error management, and a 60-second master timeout circuit breaker.

Three main classes: BaseApi (Axios wrapper), ServerApi (~70+ typed endpoints), apiStore (request tracking). See [Server API](../reference/server-api.md) for all endpoints and [API Types](../reference/api-types.md) for response schemas.

## Command Execution Pattern

Backend commands use a POST+GET polling pattern because they are not idempotent:

1. **POST /endpoint** with `{ cmd_idx, ...payload }` → Server acknowledges with `{ done: false }`
2. **Poll GET /endpoint/{cmd_idx}** every 50ms until `{ done: true, rslt: 0 }` (default max 40 attempts, ~2s excluding HTTP time)
3. **Master timeout** — 60 seconds of pending API work aborts active requests and disables the server; user must reset state

`requestOp` overrides the default with 20 polls at 5-second intervals (100 seconds of polling). Since this per-command budget exceeds the master circuit breaker, the breaker intentionally remains the effective upper bound and may terminate `requestOp` at 60 seconds.

Instant queries (`*_Inst` endpoints) return cached data immediately via GET. See [Command Pattern](command-pattern.md) for detailed rationale and [Interval Config](../reference/interval-config.md) for timing values.

## Design Decisions

**Four-layer separation** ensures each layer has a single responsibility: components render UI, stores manage state, services handle business logic, and the API layer manages HTTP communication. This makes testing easier and prevents circular dependencies.

**POST+GET polling** instead of WebSockets because backend commands are not idempotent. The polling pattern ensures the backend acknowledges receipt, the UI knows when commands complete, and the backend can return detailed status. This is slower than WebSockets but safer for non-idempotent operations.

**Stateless robot models** provide 3D visualization and kinematics without storing position state. Position is owned by the controller status store. This prevents state duplication, makes models testable in isolation, and allows multiple models to coexist.

**Svelte 5 runes** provide fine-grained reactivity without the overhead of Svelte 4 stores. Some legacy code still uses `writable`/`derived` stores during migration.

See [State Management](state-management.md) for the reactive architecture, [State Machines](state-machines.md) for critical subsystem states, and [3D Visualization Pipeline](3d-visualization-pipeline.md) for the rendering architecture.
