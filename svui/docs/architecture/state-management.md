# State Management Architecture

The application implements a reactive state architecture using Svelte 5 runes, organized into three top-level store hierarchies that manage distinct domains: system connectivity and runtime, user interface state, robot controller state, and 3D visualization.

## Store Hierarchy

The state is organized into three primary store hierarchies, each responsible for a specific domain:

- **System Store Hierarchy** — Composite over four sub-stores managing distinct system concerns:
  - `connection` — Server connection state and heartbeat management
  - `runtime` — Tracking state (`isTracking`) and the `getStatusInst` polling loop. Owns the decision to poll; calls `controllerStatus.updateStatus()` on successful polls.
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

`StatusData` → `RobotPosition` → `RobotPartOrientations` → 3D scene transforms

Each level recomputes only when its dependencies change, ensuring efficient updates. See [Telemetry Types](../reference/telemetry-types.md) for the data structures involved.

## Composite Facade Pattern

The [controller store](../reference/store-apis.md#controllerstore) implements a composite facade over 12 sub-stores. This pattern provides a single import point for components while keeping sub-stores independent and testable.

**Architectural Benefit:** Components interact with a unified API surface, hiding implementation details. New entity types can be added to sub-stores without changing the facade interface.

## Store Communication Model

Stores do not call each other directly. Instead, the communication follows a unidirectional flow:

1. **Components** call service methods
2. **Services** handle business logic and update stores
3. **Stores** trigger reactive updates in components

This separation prevents circular dependencies and clarifies where side effects occur. See the [System Architecture](architecture.md) for the complete data flow.

## Lifecycle Management

Stores are singletons created at module load time and persist for the application lifetime. Polling stores (connection heartbeat, status tracking) provide explicit cleanup methods to stop intervals when the user disconnects or navigates away.

**Design Constraint:** Stores that manage intervals or subscriptions must expose `stop*()` methods to prevent resource leaks. See [Interval Configuration](../reference/interval-config.md) for timing details.

## Related Architecture

- [System Architecture](architecture.md) — Overall layer separation and data flow
- [State Machines](state-machines.md) — State transitions for critical subsystems
- [3D Visualization Pipeline](3d-visualization-pipeline.md) — How position state flows to rendering
