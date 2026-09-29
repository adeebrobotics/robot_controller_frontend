
# Workcell Domain

**Status:** Accepted target architecture  
**Parent:** [01-macro-architecture.md](./01-macro-architecture.md)  
**Date:** September 2026

## 1. Purpose

A workcell is a configured physical unit containing a robot group and its associated axes, peripherals, coordinate frames, and production sequences. A controller manages one or a small number of workcells. The workcell domain scopes telemetry, commands, and runtime state by `workcellId`, and organizes conveyor, fixture, frame, and cycle logic into a coherent boundary.

This document specifies the workcell concept, scope in the stack, robot groups, coordinate frames, conveyors, fixtures, trajectory operations, cycles, workcell services, `workcellStore`, the jog boundary, and the backend API surface. Service responsibilities are in [06-service-architecture.md](./06-service-architecture.md); configuration in [07-configuration-lifecycle.md](./07-configuration-lifecycle.md).

## 2. Workcell concept

A workcell is the physical and logical unit the controller coordinates:

- A robot kinematic group (the arm/manipulator) with its axes.
- Auxiliary drives (conveyor motors, positioning stages).
- Passive fixtures (trays, pallets, workholding).
- Coordinate frames (world/base, conveyor, fixture).
- Production sequences (cycles, pick-and-place operations).
- Peripherals (cameras, sensors, I/O).

The controller manages one or a few workcells. The HMI presents workcell selection when multiple are configured, and scopes telemetry, commands, and configuration by `workcellId`. This is a robot-centric scope, not a plant-wide cell hierarchy; plant-level supervision integrates through the gateway (see [11-integration-and-deployment.md](./11-integration-and-deployment.md)).

## 3. Workcell scope in the stack

`workcellId` appears consistently across the architecture:

| Layer | Scoping mechanism |
| --- | --- |
| Telemetry envelope | `workcellId` field; per-scope subscriptions and sequence tracking |
| Command request | `workcellId` in target; controller validates scope |
| `telemetryStore` | Per-workcell projections; active workcell drives 3D and jog |
| `workcellStore` | Per-workcell conveyor, fixture, cycle, and frame state |
| `commandStore` | Commands tagged with `workcellId` for diagnostics and audit |
| `configStore` | Configuration scoped by workcell membership |
| HMI presentation | Workcell selector when multiple configured; active workcell context |

A stale workcell does not mark the entire telemetry feed stale; freshness and sequence tracking are per-scope. Commands issued against the wrong workcell are rejected by the controller.

## 4. Robot groups and kinematic groups

A robot group is a coordinated set of axes forming a kinematic chain. The configuration declares:

- `groups[].axs_idx_vec` — maps physical axis indices to kinematic joint slots within the group.
- `groups[].world_type` — declares the Cartesian command dimensions the group exposes: `XYZ`, `XYZRz`, or `XYZRxyz`.

Group motion primitives operate on the group as a unit:

- `groupMovePos(grp_idx, end_pos, coord_type)` — absolute coordinated move.
- `groupMoveRel(grp_idx, rel_pos, coord_type)` — relative coordinated move.
- `groupJog(grp_idx, axs_idx, step)` — jog a joint within the group.
- `groupMoveHome(grp_idx)` — move to home position.
- `groupGetCurrPos(grp_idx)` / `groupGetCurrPosInst(grp_idx)` — current position.

The world-jog degrees of freedom come from `world_type`, not from the physical axis array. A Delta robot may have several rotary physical joints while exposing only `XYZRz` as its world command space. The jog panel normalizes both separately (see [07-configuration-lifecycle.md](./07-configuration-lifecycle.md) §10).

## 5. Coordinate frames

The workcell operates in multiple coordinate frames:

| Frame | Notation | Character | Operations |
| --- | --- | --- | --- |
| World / base | `F_world` | Fixed robot base frame | Standard Cartesian jogging, trajectory positioning (`groupMovePos`, `groupMoveRel`, `groupJog`) |
| Conveyor | `F_conv` | Moving frame synchronized with conveyor encoder velocity | Dynamic rendezvous picking (`groupConvTrackPickup`, `groupConvIntercept`) |
| Fixture / container | `F_cont` | Static palletizing grid frame with pocket offsets | Descend/ascend, grid-indexed pickup/dropoff (`groupContDescend`, `groupContPickupIdx`) |

Frame calibration computes the transformation between frames:

- `convCalibratePos(cnv_idx, cam_idx)` — vision calibration computing `world→conv` transform from camera pixels and conveyor encoder position.
- `contCalibratePos(cnt_idx, cam_idx)` — vision calibration computing `world→cont` transform for fixture grid.
- `convCamCalibratePos(grp_idx, cnv_idx, cam_idx)` / `contCamCalibratePos(grp_idx, cnt_idx, cam_idx)` — group-relative calibration.

Calibrated frames are stored in `workcellStore` and used by trajectory operations to resolve targets in the correct frame.

## 6. Conveyors

A conveyor is an auxiliary drive system that transports objects through the workcell. It has:

- **Drive** — an auxiliary motor axis with speed control (`convSetSpd(cnv_idx, cnv_spd)`).
- **Encoder feedback** — belt position/velocity for frame synchronization.
- **Calibration** — camera-to-encoder correlation establishing `F_conv`.
- **Jog capability** — forward/reverse belt run with speed selection (10%, 25%, 50%, 100% of nominal).

Conveyor trajectory operations are robot group motion synchronized to the moving frame:

- `groupConvIntercept(grp_idx, cnv_idx, prt_idx, label, drop_rz)` — intercept a moving target.
- `groupConvDescend(grp_idx, cnv_idx, coord_type)` — descend to the conveyor surface.
- `groupConvTrackPickup(grp_idx, cnv_idx, coord_type)` — track and pick from the moving belt.
- `groupConvTrackDropoff(...)` — track and place onto the moving belt.
- `groupConvAscend(...)` — ascend from the conveyor.
- `groupConvPickup(...)`, `groupConvDropoff(...)`, `groupConvInterceptPickup(...)`, `groupConvInterceptDropoff(...)` — combined operations.

Conveyor axes are joggable. The jog panel includes conveyor drive controls (forward/reverse, speed selector) derived from configuration. `JogService` treats conveyor drives as auxiliary axes.

## 7. Fixtures and containers

A fixture (container, tray, pallet) is a passive mechanical structure that holds objects in a known geometry. It has:

- **Grid geometry** — width, length, spacing, pocket indexing.
- **Z-level definitions** — descend/ascend heights for palletizing.
- **State** — empty/full per pocket (`contSetEmpty`, `contSetFull`, `contNotEmpty`, `contNotFull`).
- **Calibration** — camera-to-grid correlation establishing `F_cont`.

Fixtures have zero actuators, drives, or encoder feedback. They are not joggable. The jog panel and `JogService` have zero container coupling — containers are passive reference frames, not motion targets for manual jog.

Fixture trajectory operations are robot group motion in the static grid frame:

- `groupContIntercept(grp_idx, cnt_idx, prt_idx, label, drop_rz)` — intercept a target in the fixture.
- `groupContDescend(grp_idx, cnt_idx)` — descend to a pocket.
- `groupContTrackPickup(grp_idx, cnt_idx)` — track and pick from a pocket.
- `groupContTrackDropoff(...)` — track and place into a pocket.
- `groupContAscend(...)` — ascend from the fixture.
- `groupContPickup(...)`, `groupContDropoff(...)`, `groupContInterceptPickup(...)`, `groupContInterceptDropoff(...)` — combined operations.
- `groupContPickupIdx(grp_idx, cnt_idx, prt_idx, drop_rz, i_idx, j_idx, k_idx)` — grid-indexed pickup.

## 8. Workcell trajectory operations

Conveyor and container operations are robot group motion in different coordinate frames. The actor in every command is the robot group; the frame differs:

```text
World frame:     groupMovePos, groupMoveRel, groupJog
Conveyor frame:  groupConvIntercept, groupConvDescend, groupConvTrackPickup, groupConvAscend, ...
Fixture frame:   groupContIntercept, groupContDescend, groupContTrackPickup, groupContAscend, ...
```

Motion dispatch goes through `MotionService` or a clearly defined `workcellMotion` namespace. The workcell services own calibration, state, and frame resolution; `MotionService` owns command dispatch and lifecycle. This keeps trajectory execution unified while preserving domain-specific calibration and state logic.

Conveyor drive speed (`convSetSpd`) is an auxiliary motor control operation, dispatched through the device/control API rather than the motion trajectory path.

## 9. Cycles and automation

A cycle is a production sequence coordinating robot motion, conveyor operation, and fixture interaction:

- Pick-and-place from conveyor to fixture.
- Palletizing patterns across a grid.
- Multi-part assembly sequences.

Cycle state lives in `workcellStore`: current cycle, step, progress, part counts, empty/full status. A `CycleService` (or workcell automation service) orchestrates cycles by dispatching motion primitives through `MotionService` and updating cycle state. Cycles are command-driven; the HMI presents cycle progress and allows start/stop/pause through the command plane.

## 10. Workcell services

The workcell domain contains services for conveyor, fixture, frame, and cycle logic:

| Service area | Responsibilities |
| --- | --- |
| Conveyor | Calibration, speed control, runtime state, encoder feedback, frame sync |
| Fixture | Grid geometry, pocket state (empty/full), calibration, z-level definitions |
| Frames | Camera calibration, `world→conv` and `world→cont` transforms, frame resolution |
| Cycles | Sequence orchestration, step state, progress, part counts |

Workcell services are scoped by `workcellId`. They read `configStore` for geometry and calibration parameters, write `workcellStore` for runtime state, and dispatch motion through `MotionService`. They are separate from `JogService`: the jog panel interacts with robot axes and conveyor axes, with zero container coupling.

## 11. workcellStore

`workcellStore` holds workcell runtime state:

```ts
interface WorkcellStore {
  // Scope
  activeWorkcellId(): string | null;
  setActiveWorkcell(id: string): void;
  workcellIds(): string[];

  // Conveyor state
  conveyorState(cnvIdx: number): ConveyorRuntime | null;
  updateConveyorState(cnvIdx: number, state: ConveyorRuntime): void;

  // Fixture state
  fixtureState(cntIdx: number): FixtureRuntime | null;
  updateFixtureState(cntIdx: number, state: FixtureRuntime): void;
  pocketEmpty(cntIdx: number, i: number, j: number, k: number): boolean;

  // Frames
  calibratedFrame(frameId: string): FrameTransform | null;
  updateCalibratedFrame(frameId: string, transform: FrameTransform): void;

  // Cycles
  activeCycle(): CycleState | null;
  updateCycleState(state: CycleState): void;

  // Lifecycle
  reset(): void;
}
```

Update profile is event/motion-step: state changes on calibration completion, conveyor speed change, fixture pickup/dropoff, cycle step transition. `workcellStore` is mutated by workcell services; components read projections for workcell panels and cycle monitors. On a structural config change affecting workcell membership or frames, `workcellStore.reset()` clears state and reinitializes from the new configuration.

## 12. Jog boundary

The jog panel and `JogService` interact with:

- **Robot axes** — physical kinematic joints from `config.axes` mapped through `groups[].axs_idx_vec`.
- **Conveyor axes** — auxiliary drives, joggable forward/reverse with speed selection.
- **World DOFs** — Cartesian command dimensions from `groups[].world_type`.

Containers and fixtures are excluded. They are passive mechanical structures with no actuators, drives, or encoder feedback. `JogService` has zero container coupling — it never imports or depends on container/fixture services. Fixture interaction happens through cycle and trajectory operations dispatched by workcell services and `MotionService`, not through manual jog.

This boundary is explicit in the architecture: jog is manual actuator control; workcell trajectory operations are coordinated motion in calibrated frames. The two paths share `MotionService` for dispatch but have distinct entry points, guards, and state.

## 13. Backend API surface

Workcell operations map to controller RPC endpoints:

### Conveyor operations

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `convSetSpd(cnv_idx, cnv_spd)` | `POST /conv/set_spd` | Set belt speed |
| `convCalibratePos(cnv_idx, cam_idx)` | `POST /conv/calibrate_pos` | Calibrate conveyor frame |
| `convCamCalibratePos(grp_idx, cnv_idx, cam_idx)` | `POST /conv/cam_calibrate_pos` | Group-relative conveyor calibration |
| `groupConvIntercept(...)` | `POST /group_conv/intercept` | Intercept moving target |
| `groupConvDescend(...)` | `POST /group_conv/descend` | Descend to conveyor |
| `groupConvTrackPickup(...)` | `POST /group_conv/track_pickup` | Track and pick |
| `groupConvTrackDropoff(...)` | `POST /group_conv/track_dropoff` | Track and place |
| `groupConvAscend(...)` | `POST /group_conv/ascend` | Ascend from conveyor |
| `groupConvPickup(...)` | `POST /group_conv/pickup` | Combined pickup |
| `groupConvDropoff(...)` | `POST /group_conv/dropoff` | Combined dropoff |

### Fixture/container operations

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `contCalibratePos(cnt_idx, cam_idx)` | `POST /cont/calibrate_pos` | Calibrate fixture frame |
| `contCamCalibratePos(grp_idx, cnt_idx, cam_idx)` | `POST /cont/cam_calibrate_pos` | Group-relative fixture calibration |
| `groupContIntercept(...)` | `POST /group_cont/intercept` | Intercept fixture target |
| `groupContDescend(...)` | `POST /group_cont/descend` | Descend to pocket |
| `groupContTrackPickup(...)` | `POST /group_cont/track_pickup` | Track and pick from pocket |
| `groupContAscend(...)` | `POST /group_cont/ascend` | Ascend from fixture |
| `groupContPickupIdx(...)` | `POST /group_cont/pickup_idx` | Grid-indexed pickup |
| `contSetEmpty(cnt_idx)` | `POST /cont/set_empty` | Mark fixture empty |
| `contSetFull(cnt_idx, prt_idx)` | `POST /cont/set_full` | Mark fixture full with part |
| `contNotEmpty(cnt_idx, val)` | `POST /cont/not_empty` | Query/set not-empty state |
| `contNotFull(cnt_idx, prt_idx, val)` | `POST /cont/not_full` | Query/set not-full state |

All operations follow the command lifecycle (see [03-command-lifecycle.md](./03-command-lifecycle.md)): dispatch, acknowledge, execute, complete/fail, with `cmd_idx`/`done`/`rslt` mapped through the legacy adapter.

## 14. Cross-references

- [01-macro-architecture.md](./01-macro-architecture.md) — overview and index
- [06-service-architecture.md](./06-service-architecture.md) — workcell services, MotionService dispatch
- [07-configuration-lifecycle.md](./07-configuration-lifecycle.md) — jog normalization, entity identity, config reset
- [05-hmi-data-layer.md](./05-hmi-data-layer.md) — workcellStore, reactive isolation
- [03-command-lifecycle.md](./03-command-lifecycle.md) — command lifecycle for workcell operations
- [04-telemetry-architecture.md](./04-telemetry-architecture.md) — workcellId scoping in telemetry
- [11-integration-and-deployment.md](./11-integration-and-deployment.md) — multi-workcell connectivity, gateway
