
# HMI Data Layer

**Status:** Accepted target architecture  
**Parent:** [01-macro-architecture.md](./01-macro-architecture.md)  
**Date:** September 2026

## 1. Purpose

The HMI data layer holds reactive state in domain-scoped stores. Each store owns a distinct data domain with its own update profile, mutability rules, and consumers. Services write to stores through typed actions; components read projections and emit intents. The layer isolates high-rate telemetry from static configuration, command lifecycle from device state, and UI presentation from controller data.

This document specifies the store inventory, reactive isolation, store/service/component interaction, derived projections, reset semantics, and lifecycle management. The telemetry feed is specified in [04-telemetry-architecture.md](./04-telemetry-architecture.md); the command plane in [03-command-lifecycle.md](./03-command-lifecycle.md); configuration reset in [07-configuration-lifecycle.md](./07-configuration-lifecycle.md).

## 2. Domain store inventory

| Store | Responsibility | Data | Update profile | Mutability | Consumers |
| --- | --- | --- | --- | --- | --- |
| `telemetryStore` | Controller observations | Joint/axis positions, TCP/world pose, velocities, timestamps, quality | High frequency, stream-driven | Read-only from controller | 3D, jog, position cards, charts |
| `deviceStore` | Hardware and controller health | Servo state, alarms, operating mode, EtherCAT health, link health | Event/slow | Via device services | Header, status, jog guards |
| `configStore` | Authoritative configuration | Config snapshot, revision, validation state | Infrequent | Only via `ConfigService` | Settings, jog normalization, model loading |
| `workcellStore` | Workcell runtime | Conveyor state, fixture state, cycle state, calibrated frames | Event/motion step | Via workcell services | Workcell and cycle panels |
| `commandStore` | Command lifecycle | Active and recent command records | Per command | Via command orchestration | Progress, retry, audit, diagnostics |
| `connectionStore` | Controller session | Endpoint, connection state, heartbeat, reconnect state | Event | Via connection/telemetry services | App shell, command guards |
| `runtimeStore` | Subscription lifecycle | Subscription ownership, visibility policy, lifecycle handles | Lifecycle | Via runtime coordinator | HMI infrastructure |
| `uiStore` | Presentation state | Active panel, toolbar, dialogs, preferences | User interaction | Local UI only | Presentation |
| `roboVizStore` | Visualization state | Active model instance, scene projections, render metadata | Render lifecycle | Via model/renderer APIs | 3D view |

Each store is created by a factory function and exported as a singleton. Stores expose state through reactive getters rather than direct property access, allowing validation and side effects without breaking the reactive contract.

## 3. Compatibility facades

The existing `controllerStore` is a composite facade over twelve sub-stores (config, axis, group, camera, conveyor, container, part, cycle, ethercat, ethernet, status, validation). It remains as a thin migration facade: existing callers continue working, while new code depends on the narrowest domain store.

`controllerStatus` is a pure-data compatibility projection. It receives updates from `TelemetryService` and exposes derived positions, servo states, and alarms. It owns no intervals and imports no runtime coordinator. As `telemetryStore` and `deviceStore` absorb its responsibilities, `controllerStatus` is reduced to a derivation layer or removed.

The facade migration is incremental. A store is removed from the facade only after all consumers import the domain store directly.

## 4. Reactive isolation

Dependencies flow in one direction:

```text
TelemetryService ──> telemetryStore ──> telemetry projections
DeviceService ─────> deviceStore ─────> device projections
ConfigService ─────> configStore ─────> configuration projections
Workcell services ─> workcellStore ──> workcell projections
Command service ───> commandStore ───> command projections
```

High-rate telemetry updates leave static configuration trees untouched. A position update invalidates `telemetryStore` projections and the components that read them; it does not invalidate `configStore`, `workcellStore`, or the settings panel. Derived view models select only the fields a feature requires, so a component reading axis positions does not re-render when an unrelated alarm changes.

Svelte 5 runes (`$state`, `$derived`) provide fine-grained reactivity. Each level of a derivation chain recomputes only when its dependencies change:

```text
StatusData
  -> controllerStatus.currentPosition()
  -> RobotPartOrientations
  -> 3D scene transforms
```

The render loop samples the latest frame from the telemetry buffer independently of this chain (see [09-visualization-architecture.md](./09-visualization-architecture.md)). The reactive chain drives operator-visible UI; the render buffer drives the 3D scene.

## 5. Store, service, and component interaction

The three layers have distinct responsibilities:

**Stores** hold reactive state and derived projections. They expose typed read operations (getters, derived values) and typed update actions. They track freshness, revision, and error metadata. RPC mechanics and subscription lifecycle live in the service and transport layers; stores contain no intervals and no HTTP calls.

**Services** own side effects and orchestration. They validate local preconditions, coordinate RPC calls and state transitions, own retries/cancellation/timeout/subscription/reset, and update stores through typed actions. Services translate controller DTOs and errors into domain results.

**Components** render store projections and local view models. They own local form drafts and transient interaction state. They emit typed intents to application/domain services. Transport clients and store mutation are service-layer responsibilities; a component invokes a domain service or feature facade and reads the resulting store projection.

```text
Component
  -> reads store projections (reactive)
  -> emits typed intent to service
  -> service orchestrates RPC + store updates
  -> store projection updates
  -> component re-renders
```

This keeps components presentation-focused, services testable in isolation, and stores as the single reactive source of truth.

## 6. Derived projections and view models

Stores expose derived projections computed with `$derived` and `$derived.by`. A view model is a UI-derived object that combines store data into a presentation shape. View models are not persisted entities; they are recomputed when their dependencies change.

Example — jog view model:

```ts
const jogAxes = $derived.by<JogItem[]>(() => {
  const rawAxes = configStore.axes() ?? [];
  const positions = telemetryStore.jointPositions() ?? [];
  const servos = deviceStore.axesServoStatus() ?? [];

  return rawAxes.map((axis, i) => ({
    id: `axis-${i}`,
    index: i,
    label: axis.name || `Axis ${i}`,
    category: 'robot_joint',
    isLinear: axis.linear ?? false,
    unit: axis.linear ? 'mm' : '°',
    limits: { min: axis.min_pos, max: axis.max_pos },
    currentPosition: positions[i] ?? 0,
    servoEnabled: servos[i] ?? false,
  }));
});
```

The view model rebuilds when `configStore`, `telemetryStore`, or `deviceStore` changes. It is local state derivation, not a backend watcher. Configuration refresh happens through `ConfigService` at explicit lifecycle points (see [07-configuration-lifecycle.md](./07-configuration-lifecycle.md)); the view model updates naturally from the refreshed store.

Change detection in config dialogs uses `$derived.by`:

```ts
const hasChanges = $derived.by(() => {
  if (!editing || !original) return false;
  return JSON.stringify(editing) !== JSON.stringify(original);
});
```

This evaluates a reactive expression to a boolean. The `$derived(() => ...)` form returns a function and is incorrect for change detection.

## 7. Reset semantics

A structural configuration change is a lifecycle boundary. The HMI quiesces the affected scope, resets dependent stores, reinitializes models and subscriptions, and re-enables commands. Coordinated reset replaces hot-patching live reactive trees.

Reset scope is classified by change type:

| Change | Reset scope |
| --- | --- |
| Labels, limits, non-structural parameters | Config projections and affected view models |
| Axis/group mappings, workcell membership, frame definitions | Config, telemetry projections, device projections, workcell state, command guards |
| Robot model or kinematic parameters | All above plus `roboVizStore` model disposal/reload |
| EtherCAT topology or drive mapping | Device state, telemetry mapping, config projections, workcell/motion guards |
| Controller/session replacement | All controller-scoped stores and service subscriptions |

Each store exposes an explicit `reset()` or `clear()` action. The reset sequence is orchestrated by `ConfigService` and the runtime coordinator:

```text
1. Quiesce command submission for the affected scope.
2. Stop or detach telemetry and device subscriptions.
3. Mark affected stores resetting; clear stale projections.
4. Dispose affected robot models and renderer bindings.
5. Activate or load the new authoritative configuration.
6. Recreate scoped stores and derived view models.
7. Reconnect telemetry/device subscriptions using the new revision.
8. Re-enable commands after health and configuration checks pass.
```

Full specification: [07-configuration-lifecycle.md](./07-configuration-lifecycle.md).

## 8. Lifecycle management

Stores are singletons created at module load and persist for the application lifetime. Stores that manage intervals or subscriptions expose explicit cleanup:

- `connectionStore` owns session lifecycle: `initConnection`, `checkConnection`, `startConnectionCheck`, `stopConnectionCheck`, `destroy`.
- `runtimeStore` owns subscription handles: `startPositionTracking`, `stopPositionTracking`, `togglePositionTracking`. In the target architecture, these delegate to `TelemetryService` reference-counted ownership.
- `roboVizStore` owns model lifecycle: `loadModel`, `disposeModel`, `reset`.

A store that creates a timer or subscription exposes a `stop*()` or `destroy()` method. The runtime coordinator ensures cleanup on disconnect, navigation, or reset. Resource leaks from uncleaned intervals are a design defect.

Automatic status monitoring (the 5 s health timer) runs continuously once started and cannot be user-disabled. Its slow timer is internally paused while fast position tracking is active. In the target architecture, this mutual exclusion becomes an internal rate-policy detail of `TelemetryService`; the store contract is preserved.

## 9. Svelte 5 runes

Modern stores use Svelte 5 runes for fine-grained reactivity:

- `$state` declares reactive state.
- `$derived` and `$derived.by` compute derived values.
- Factory functions with singleton export encapsulate private state and expose a public API.

```ts
function createTelemetryStore() {
  let _frames = $state<TelemetryFrame[]>([]);
  let _quality = $state<'good' | 'stale' | 'degraded'>('good');

  return {
    frames: () => _frames,
    quality: () => _quality,
    updateFrame(frame: TelemetryFrame) { /* ... */ },
    reset() { /* ... */ },
  };
}

export const telemetryStore = createTelemetryStore();
```

The migration from Svelte 4 `writable`/`derived` stores is gradual. Legacy patterns remain in `JogService` and the syslog service. Runes provide simpler syntax, better TypeScript support, and no subscription overhead; the migration requires careful handling of reactive bindings in components.

## 10. Cross-references

- [01-macro-architecture.md](./01-macro-architecture.md) — overview and index
- [04-telemetry-architecture.md](./04-telemetry-architecture.md) — telemetry feed, envelope, buffering, publication
- [03-command-lifecycle.md](./03-command-lifecycle.md) — commandStore and command lifecycle
- [06-service-architecture.md](./06-service-architecture.md) — service responsibilities and store interaction
- [07-configuration-lifecycle.md](./07-configuration-lifecycle.md) — reset semantics, config authority, entity identity
- [09-visualization-architecture.md](./09-visualization-architecture.md) — roboVizStore, render loop, model lifecycle
