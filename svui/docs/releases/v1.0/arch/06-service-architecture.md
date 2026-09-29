
# Service Architecture

**Status:** Accepted target architecture  
**Parent:** [01-macro-architecture.md](./01-macro-architecture.md)  
**Date:** September 2026

## 1. Purpose

The service layer owns business logic and orchestration. Services validate local preconditions, coordinate RPC calls and state transitions, manage retries/cancellation/timeout/subscription/reset, and update stores through typed actions. Components invoke services and read store projections; stores hold reactive state without RPC mechanics.

This document specifies the service inventory, responsibilities, interfaces, side-effect ownership, error handling, and orchestration patterns. Store interaction is in [05-hmi-data-layer.md](./05-hmi-data-layer.md); the RPC surface in [02-rpc-api-architecture.md](./02-rpc-api-architecture.md).

## 2. Service inventory

| Service | Owns | Key operations | Store interactions | RPC modules |
| --- | --- | --- | --- | --- |
| `TelemetryService` | Controller observation feed | Transport selection, sequencing, freshness, fan-out, reconnect | Writes `telemetryStore`, `deviceStore` | `telemetry.api.ts` |
| `MotionService` | Command-oriented motion dispatch | Axis/group moves, workcell-frame primitives, stop, command lifecycle | Writes `commandStore`; reads `telemetryStore`, `configStore` | `motion.api.ts` |
| `JogService` | Manual-control specialization | Guards, lease/queue, world vs physical normalization | Reads `configStore`, `telemetryStore`, `deviceStore`; writes `commandStore` | via `MotionService` |
| `DeviceService` | Hardware lifecycle | Fieldbus init/state, servo, alarms, I/O, recovery | Writes `deviceStore`, `commandStore` | `control.api.ts`, `system.api.ts` |
| `ConfigService` | Configuration I/O and lifecycle | Load, validate, save, activate, revision, reset orchestration | Writes `configStore`; orchestrates reset of dependents | `config.api.ts` |
| Workcell services | Conveyor, fixture, frame, cycle domain logic | Calibration, speed, trajectory dispatch, cycle state | Writes `workcellStore`, `commandStore` | `workcell.api.ts`, via `MotionService` |
| `RobotLoader` | Model and asset factory | Model instantiation, asset loading, disposal | Writes `roboVizStore` | — (local assets) |
| `PyodideWorkerService` | Worker lifecycle for analysis | Lint, dry-run, preview, termination | Writes syslog; reads `configStore` for context | — (worker IPC) |

Each service is a singleton created by a factory function with a private constructor. The factory pattern enables lazy initialization, dependency injection for testing, and clean module boundaries.

## 3. TelemetryService

`TelemetryService` is the sole owner of controller observation acquisition. Full telemetry plane specification: [04-telemetry-architecture.md](./04-telemetry-architecture.md).

Responsibilities:

- Selects stream or polling transport based on negotiated capabilities.
- Maintains one subscription per controller session and workcell scope.
- Validates sequence, schema, timestamps, and quality on every packet.
- Writes the latest-frame buffer for the render loop.
- Publishes thresholded projections to `telemetryStore` and `deviceStore`.
- Reconnects with bounded backoff on stream loss.
- Applies visibility and adaptive-rate policy.
- Exposes reference-counted `startTracking(scope)` / `stopTracking(scope)`.

`TelemetryService` does not dispatch commands. It observes and fans out.

## 4. MotionService

`MotionService` is the command-oriented motion boundary. It handles:

- Axis and group motion: absolute, relative, velocity, coordinated moves.
- Workcell-frame motion primitives: conveyor-frame and fixture-frame trajectories dispatched through the same command lifecycle.
- Stop and emergency-stop requests with priority over queued motion.
- Command identity (`commandId`, `idempotencyKey`), deadlines, and result mapping.
- Controller completion and error translation into `DomainError`.

`MotionService` does not poll positions. Physical completion is observed through telemetry by `TelemetryService` and correlated with command status in `commandStore`. The service dispatches, tracks lifecycle, and reports; the telemetry plane confirms physical effect.

Interface:

```ts
interface MotionService {
  axisJog(axisIndex: number, step: number): Promise<ServiceResponse<CommandStatus>>;
  axisMovePos(axisIndex: number, endPos: number): Promise<ServiceResponse<CommandStatus>>;
  axisMoveRel(axisIndex: number, relPos: number): Promise<ServiceResponse<CommandStatus>>;
  groupMovePos(groupIndex: number, endPos: number[], coordType: CoordType): Promise<ServiceResponse<CommandStatus>>;
  groupMoveRel(groupIndex: number, relPos: number[], coordType: CoordType): Promise<ServiceResponse<CommandStatus>>;
  groupJog(groupIndex: number, axisIndex: number, step: number): Promise<ServiceResponse<CommandStatus>>;
  stopAxis(axisIndex: number): Promise<ServiceResponse<CommandStatus>>;
  stopGroup(groupIndex: number): Promise<ServiceResponse<CommandStatus>>;
  emergencyStop(): Promise<ServiceResponse<CommandStatus>>;
  moveInConveyor(groupIndex: number, conveyorIndex: number, op: WorkcellOp): Promise<ServiceResponse<CommandStatus>>;
  moveInFixture(groupIndex: number, fixtureIndex: number, op: WorkcellOp): Promise<ServiceResponse<CommandStatus>>;
}
```

## 5. JogService

`JogService` specializes motion for manual control. It sits above `MotionService` and adds jog-specific policy:

- Derives physical-axis controls and world-frame controls from the current `configStore` snapshot and `telemetryStore` positions (see [07-configuration-lifecycle.md](./07-configuration-lifecycle.md) §10 for normalization).
- Validates local soft-limit, servo, mode, and link guards for fast operator feedback.
- Enforces a bounded jog queue or lease: at most one active pulse, bounded pending work.
- Releases jog state on button release, lease timeout, control-link degradation, or panel lifecycle loss.
- Treats conveyor drives as auxiliary joggable axes where configured.
- Has no dependency on passive fixtures or container configuration.

The controller is the final validator. `JogService` checks local preconditions for responsiveness; the controller revalidates against authoritative limits, configuration, mode, and permissions. After dispatch, the panel waits for telemetry to confirm physical position; it does not optimistically replace displayed position with the requested target.

Interface:

```ts
interface JogService {
  jogAxis(axisIndex: number, step: number): Promise<ServiceResponse<CommandStatus>>;
  jogWorld(groupIndex: number, dof: WorldDof, step: number): Promise<ServiceResponse<CommandStatus>>;
  jogConveyor(conveyorIndex: number, direction: 'forward' | 'reverse', speedPct: number): Promise<ServiceResponse<CommandStatus>>;
  startLease(axisIndex: number): LeaseHandle;
  renewLease(handle: LeaseHandle): void;
  releaseLease(handle: LeaseHandle): void;
  releaseAllLeases(): void;
  getJogState(): JogState;
}
```

## 6. DeviceService

`DeviceService` owns controller and hardware lifecycle operations. It replaces the overloaded `SystemService`, which currently mixes frontend runtime info, hardware control, and configuration persistence.

Responsibilities:

- EtherCAT/fieldbus initialization and state transitions: `INIT → PRE_OP → SAFE_OP → OP`.
- Device/node discovery and diagnostics.
- Servo power and alarm reset requests.
- Authorized digital I/O operations.
- Controller reset and recovery coordination.

UI shell state and proxy-target configuration are presentation and connection concerns, owned by `uiStore` and `connectionStore` respectively.

Interface:

```ts
interface DeviceService {
  initNetwork(): Promise<ServiceResponse<CommandStatus>>;
  initAxes(): Promise<ServiceResponse<CommandStatus>>;
  requestPreOp(): Promise<ServiceResponse<CommandStatus>>;
  requestOp(): Promise<ServiceResponse<CommandStatus>>;
  setAxisServo(axisIndex: number, state: boolean): Promise<ServiceResponse<CommandStatus>>;
  setGroupServo(groupIndex: number, state: boolean): Promise<ServiceResponse<CommandStatus>>;
  clearAxisAlarms(axisIndex: number): Promise<ServiceResponse<CommandStatus>>;
  clearGroupAlarms(groupIndex: number): Promise<ServiceResponse<CommandStatus>>;
  setDigitalOutput(axisIndex: number, bitOffset: number, state: boolean): Promise<ServiceResponse<CommandStatus>>;
  resetController(): Promise<ServiceResponse<CommandStatus>>;
  getSlaveCount(): Promise<ServiceResponse<number>>;
}
```

## 7. ConfigService

`ConfigService` is the sole owner of configuration I/O and transformation. Full configuration lifecycle: [07-configuration-lifecycle.md](./07-configuration-lifecycle.md).

Responsibilities:

- Loads, validates, saves, and activates controller configuration.
- Strips HMI-only metadata (`uiKey`, `index`, `entityType`) before submission.
- Attaches HMI view metadata after loading.
- Computes dirty state and diffs between saved and working copies.
- Tracks `configRevision` or content digest.
- Performs an authoritative reload after a successful commit.
- Classifies changes as structural or in-place.
- Orchestrates the coordinated reset of dependent stores for structural changes.

Dialogs edit local drafts. `configStore` is updated only by `ConfigService` after authoritative reload. The service is the single path between the controller configuration API and the HMI configuration state.

Interface:

```ts
interface ConfigService {
  loadConfiguration(): Promise<ServiceResponse<Controller>>;
  saveConfiguration(fileName?: string): Promise<ServiceResponse<void>>;
  validateConfig(config: Controller): ValidationResult;
  activateConfig(config: Controller): Promise<ServiceResponse<{ revision: string }>>;
  reloadAuthoritativeConfig(): Promise<ServiceResponse<Controller>>;
  getRevision(): string | null;
  stripUIMetadata(config: Controller): Controller;
  attachViewMetadata(config: Controller): Controller;
  classifyChange(oldConfig: Controller, newConfig: Controller): ChangeClass;
  listConfigFiles(): Promise<ServiceResponse<string[]>>;
}
```

## 8. Workcell services

The workcell domain contains conveyor, fixture, frame, and cycle logic. Full workcell specification: [08-workcell-domain.md](./08-workcell-domain.md).

Workcell services handle:

- Conveyor calibration, speed control, and runtime state.
- Fixture/container geometry, grid state, and empty/full tracking.
- Camera and coordinate-frame calibration.
- Cycle and automation state orchestration.

Workcell trajectory operations (intercept, descend, track pickup, ascend) are robot group motion in different coordinate frames. Motion dispatch goes through `MotionService` or a `workcellMotion` namespace; conveyor speed is an auxiliary drive operation; fixtures are passive geometry. `JogService` and the jog panel interact with robot axes and conveyor axes, with zero container coupling.

## 9. RobotLoader

`RobotLoader` is a model and asset factory. Full visualization specification: [09-visualization-architecture.md](./09-visualization-architecture.md).

Responsibilities:

- Selects a model from authoritative configuration (`config.groups[0].model_name` or `config.model`).
- Instantiates the kinematic solver implementing the `RobotModel` interface.
- Loads GLTF/GLB assets asynchronously.
- Caches model instances to avoid redundant loads.
- Manages resource disposal (geometries, materials, textures) on model switch or unmount.

Models are stateless with respect to live position. `telemetryStore` owns observed position; the model computes part orientations from position data passed per update. The controller owns execution kinematics and safety; browser-side models are for display and preview.

## 10. PyodideWorkerService

`PyodideWorkerService` manages the Web Worker lifecycle for script analysis. Full scripting specification: [10-scripting-and-jobs.md](./10-scripting-and-jobs.md).

Responsibilities:

- Lazily initializes the Pyodide Worker on first `asyncRun()`.
- Sends code and context to the worker; streams stdout/stderr back.
- Provides hard cancellation via `terminate()`.
- Tracks execution state: `IDLE → RUNNING → COMPLETED/ERROR`.

The worker owns linting, syntax validation, dry-run, and trajectory preview. Production execution is a controller-side job with a manifest carrying capabilities, duration limit, motion envelope, configuration revision, result, and audit context. Worker termination cancels local analysis; an accepted controller job has an independent cancellation contract.

## 11. Service patterns

### Singleton via factory

```ts
const createMotionService = (): MotionService => {
  // private state and dependencies
  return {
    axisJog: async (axisIndex, step) => { /* ... */ },
    // ...
  };
};

export const motionService = createMotionService();
```

The factory enables lazy initialization, dependency injection for testing, and a clean public API over private state.

### ServiceResponse

All service methods return a standardized response:

```ts
interface ServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: DomainError;
}
```

This provides consistent error handling, type-safe responses, and clear success/failure indication across all services.

### Retry policy

Services implement automatic retry for transient failures on idempotent operations:

- Configurable retry attempts (default: 1).
- Exponential backoff between retries.
- Retry only for idempotent operations; non-idempotent commands use `idempotencyKey` for duplicate suppression rather than blind retry.

### Three-tier error handling

| Tier | Responsibility |
| --- | --- |
| Service | Catches and translates API errors to `DomainError`; implements retry; validates responses; logs with context |
| Store | Holds error state for UI display; provides error clearing; tracks error history |
| Component | Displays errors; offers retry/recovery actions; disables controls during errors |

Error types: `transport`, `controller`, `validation`, `safety`, `timeout`. Each has a distinct operator meaning and recovery path (see [02-rpc-api-architecture.md](./02-rpc-api-architecture.md) §8).

## 12. Service and service boundaries

Services compose without circular dependencies:

- `JogService` → `MotionService` for motion dispatch; adds jog-specific guards and lease policy.
- `ConfigService` → reset orchestration across `telemetryStore`, `deviceStore`, `workcellStore`, `roboVizStore`, `commandStore`; coordinates with `TelemetryService` for subscription detach/reattach.
- `TelemetryService` operates independently of `MotionService`; observation and command dispatch are separate concerns.
- `DeviceService` operates independently of UI shell state; hardware lifecycle and presentation are separate.
- Workcell services → `MotionService` for trajectory dispatch; own calibration and state separately.

The dependency direction is: jog → motion → API; config → reset orchestration → stores; telemetry → stores; device → API. No service imports a component or a store's internal state directly; all store interaction is through typed actions.

## 13. Store and service interaction

Services update stores through typed actions:

```text
service.performOperation()
  -> await apiCall()
  -> store.updateState(result)
```

Stores expose getters that return service state where appropriate:

```text
store.getState()
  -> service.getCurrentState()
```

Components orchestrate by calling services and reading stores:

```text
component.handleUserAction()
  -> service.performOperation()
  -> store.getState() // reactive update
```

Services read store state to validate operations:

```text
service.performOperation()
  -> config = store.getConfiguration()
  -> validate(config)
  -> proceed with operation
```

This keeps components presentation-focused, services in control of side effects, and stores as the reactive source of truth.

## 14. Cross-references

- [01-macro-architecture.md](./01-macro-architecture.md) — overview and index
- [05-hmi-data-layer.md](./05-hmi-data-layer.md) — store inventory, reactive isolation, interaction rules
- [02-rpc-api-architecture.md](./02-rpc-api-architecture.md) — RPC domains, API modules, error model
- [03-command-lifecycle.md](./03-command-lifecycle.md) — command identity, lifecycle, queueing
- [04-telemetry-architecture.md](./04-telemetry-architecture.md) — telemetry feed, buffering, publication
- [07-configuration-lifecycle.md](./07-configuration-lifecycle.md) — config authority, reset orchestration
- [08-workcell-domain.md](./08-workcell-domain.md) — workcell services and domain logic
- [09-visualization-architecture.md](./09-visualization-architecture.md) — RobotLoader, model lifecycle
- [10-scripting-and-jobs.md](./10-scripting-and-jobs.md) — PyodideWorkerService, job hand-off
