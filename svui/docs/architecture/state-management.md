# State Management Architecture

The application implements a reactive state architecture using Svelte 5 runes, organized into three top-level store hierarchies that manage distinct domains: system connectivity and runtime, user interface state, robot controller state, and 3D visualization.

## Store Hierarchy

The state is organized into three primary store hierarchies, each responsible for a specific domain:

- **System Store Hierarchy** — Composite over four sub-stores managing distinct system concerns:
  - `connection` — Server connection state and heartbeat management. Automatically starts status tracking on successful connection.
  - `runtime` — Dual-timer polling system with mutual exclusion:
    - **Status Tracking** (automatic, 5s interval) — Continuous health monitoring that cannot be stopped. Updates `statusHealth` for statusbar display.
    - **Position Tracking** (user-controlled, 200ms prod / 1000ms dev) — High-frequency updates that gate Viz3D redraws via `positionUpdatedAt`.
    - When position tracking is active, status tracking is automatically paused.
    - When position tracking stops, status tracking automatically resumes.
    - Both timers call `getStatusInst()` and update `controllerStatus`.
  - `ui` — App shell UI state: sidebar panel selection and viz toolbar visibility
  - `api` — Centralized request tracking, logging, and circuit breaker pattern
  
  See [Store APIs Reference](../reference/store-apis.md#system) for complete API surface.

- **Controller Store** — Composite facade over 12 sub-stores managing robot configuration, axes, groups, cameras, conveyors, containers, parts, cycles, EtherCAT, Ethernet, real-time status data, and validation. The `status` sub-store is a pure data store that receives updates from `runtime` and exposes reactive derivations (positions, servo states, alarms). See [Store APIs Reference](../reference/store-apis.md#controller) for the unified API.

- **RoboViz Store** — Manages robot model loading and 3D visualization state, delegating position tracking lifecycle to the system/runtime store. See [Store APIs Reference](../reference/store-apis.md#roboviz) for details.

## Factory Pattern with Singleton Export

Each store is implemented as a factory function that returns a reactive state object using Svelte 5 runes (`$state`, `$derived`). The factory pattern enables clean separation of private state from public API, while singleton export ensures a single instance across the application.

**Design Decision:** Stores expose state through reactive getters rather than direct property access. This pattern allows stores to control access, add validation, and implement side effects without breaking the reactive contract.

## Svelte 5 Runes vs Legacy Stores

Modern stores use Svelte 5 runes for fine-grained reactivity. The migration from Svelte 4 `writable`/`derived` stores is gradual, with legacy patterns remaining in [JogService](../reference/store-apis.md#jogservice) and the [syslog service](../reference/store-apis.md#syslog).

**Trade-off:** Svelte 5 runes provide simpler syntax, better TypeScript support, and no subscription overhead. However, the migration requires careful handling of reactive bindings in components.

## Derived State Chains

Stores use `$derived` to compute values from other state, creating efficient reactive chains. For example, the telemetry pipeline creates a derivation chain:

`StatusData` → `controllerStatus.currentPosition()` → `RobotPartOrientations` → 3D scene transforms

The runtime controls the polling frequency through two independent timers:
- **Status tracking** (5s, automatic) — Updates `controllerStatus` for alarms, servo states, and health monitoring. Does not trigger Viz3D redraws.
- **Position tracking** (200ms/1s, user-controlled) — Updates `controllerStatus` AND sets `positionUpdatedAt` to gate Viz3D redraws.

Each level recomputes only when its dependencies change, ensuring efficient updates. See [Telemetry Types](../reference/telemetry-types.md) for the data structures involved.

## Composite Facade Pattern

The [controller store](../reference/store-apis.md#controllerstore) implements a composite facade over 12 sub-stores. This pattern provides a single import point for components while keeping sub-stores independent and testable.

**Architectural Benefit:** Components interact with a unified API surface, hiding implementation details. New entity types can be added to sub-stores without changing the facade interface.

## Store Communication Model

Most component actions follow a unidirectional flow:

1. **Components** call service methods or system actions
2. **Services** handle business logic and update domain stores
3. **Stores** trigger reactive updates in components

The system/runtime store is an intentional orchestration exception: it owns polling side effects and writes fresh `getStatusInst()` snapshots into `controllerStatus`. The controller status store remains a pure data/derivation store and does not import runtime. This keeps the polling lifecycle out of the controller domain without creating a circular dependency.

See the [System Architecture](architecture.md) for the complete data flow.

## Lifecycle Management

Stores are singletons created at module load time and persist for the application lifetime. Polling stores (connection heartbeat and system/runtime controller polling) provide explicit cleanup methods to stop intervals when the user disconnects or navigates away. Automatic status monitoring cannot be user-disabled; its slow timer is internally paused while fast position tracking is active.

**Design Constraint:** Stores that manage intervals or subscriptions must expose `stop*()` methods to prevent resource leaks. See [Interval Configuration](../reference/interval-config.md) for timing details.

## Related Architecture

- [System Architecture](architecture.md) — Overall layer separation and data flow
- [State Machines](state-machines.md) — State transitions for critical subsystems
- [3D Visualization Pipeline](3d-visualization-pipeline.md) — How position state flows to rendering
