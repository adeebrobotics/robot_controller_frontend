
# Visualization Architecture

**Status:** Accepted target architecture  
**Parent:** [01-macro-architecture.md](./01-macro-architecture.md)  
**Date:** September 2026

## 1. Purpose

The 3D visualization pipeline renders robot models in real time using Three.js. Robot models are stateless with respect to live position: the model owns geometry, coordinate transforms, and display kinematics; `telemetryStore` owns observed position; the controller owns execution kinematics and safety. A latest-frame telemetry buffer feeds the render loop independently of Svelte reactivity and network cadence.

This document specifies the rendering architecture, the `RobotModel` contract, the model system components, the kinematics boundary, coordinate transforms, the telemetry-to-render pipeline, resource lifecycle, model loading, extension points, and `roboVizStore`. The telemetry feed is in [04-telemetry-architecture.md](./04-telemetry-architecture.md); configuration-driven model selection in [07-configuration-lifecycle.md](./07-configuration-lifecycle.md).

## 2. Rendering architecture

`Viz3dRenderer` manages the complete Three.js scene lifecycle:

- **Scene graph** — container for all 3D objects: robot models, workspace elements, coordinate helpers.
- **Camera system** — perspective camera with OrbitControls for user interaction.
- **Render loop** — 60 FPS target using `requestAnimationFrame` with delta-time capping.
- **Lighting** — ambient and directional lights for material rendering.
- **Coordinate helpers** — axes helper for spatial reference.

The renderer is instantiated by the `Viz3D` component and manages its own lifecycle, including resize handling and resource cleanup. The render loop runs independently of network delivery and Svelte component updates; it samples the latest telemetry frame at display cadence.

## 3. RobotModel contract

Robot models implement a stable interface. Models are stateless: they do not store position data. Position is owned by `telemetryStore` and passed to the model on each update.

```ts
interface RobotModel {
  modelId: string;
  config: RobotConfig;

  loadAssets(): Promise<void>;
  getObject3D(): THREE.Object3D;
  getPartOrientations(position: RobotPosition): Map<string, Orientation>;
  getDefaultPosition(): RobotPosition;
  dispose(): void;
}
```

- `loadAssets()` — asynchronously loads GLTF geometry and materials.
- `getObject3D()` — returns the Three.js scene graph root.
- `getPartOrientations(position)` — computes part transforms from position data. This is the kinematics entry point; it converts backend coordinates to Three.js coordinates and returns per-part orientations.
- `getDefaultPosition()` — returns the model's home/default pose for initialization.
- `dispose()` — releases geometries, materials, textures, and scene graph references.

The stateless design enables multiple models to share the same position data, makes models testable in isolation, and simplifies model switching. The model is a pure function of position → orientations; live state lives elsewhere.

## 4. Model system components

The robot model system has four components:

**Configuration** — robot-specific parameters: dimensions, limits, kinematics constants. Loaded from the controller configuration file. Includes model identification (`modelId`, manufacturer, serial), physical constraints (max reach, payload, DOF), kinematics parameters (DH parameters for serial robots, arm lengths for delta robots), and visualization settings (camera position, workspace display).

**Parts** — maps robot parts to 3D model files (GLTF/GLB). Defines part inventory (base, arms, platform, end effector), file paths, scale factors, position offsets, part hierarchy (parent-child), and material definitions (PBR properties: color, metalness, roughness). Part names match GLTF scene node names and are used for kinematics-to-visualization mapping.

**Kinematics** — implements robot-specific algorithms for computing part orientations from joint positions. The mathematical core of the model system.

**Model** — implements the `RobotModel` interface, orchestrating configuration, parts, and kinematics into a unified API. This is the primary interface used by the visualization pipeline.

```text
src/lib/robo_models/NEW_ROBOT/
  ├── NEW_ROBOT_config.ts       // Configuration definition
  ├── NEW_ROBOT_parts.ts        // Parts and assets
  ├── NEW_ROBOT_kinematics.ts   // Kinematics algorithms
  └── NEW_ROBOT_model.ts        // Model implementation (RobotModel)
```

## 5. Kinematics boundary

Two kinematics domains operate at different authorities:

**Display kinematics (model, browser)** — computes part orientations for visualization. Forward kinematics maps joint angles to part transforms. Inverse kinematics maps platform/end-effector pose to joint angles (where applicable). Computations complete in <1 ms, run on the main thread, use pure TypeScript with no external dependencies, and are cached when inputs do not change. Orientations use quaternions for numerical stability; singularities are detected and reported.

**Execution kinematics (controller)** — the authoritative kinematics used for motion planning, limit enforcement, and safety. The controller validates every motion request against its own kinematic model.

The display kinematics provides visualization and preview. The controller owns execution. A trajectory previewed in the browser is validated by the controller before execution; the same kinematics crate compiles to WASM for browser staging and native for controller execution, providing sim-to-real parity (see [10-scripting-and-jobs.md](./10-scripting-and-jobs.md)).

### Supported kinematics types

**Delta robot (Adeeb-D1000Z)** — parallel kinematics with three arms. Forward kinematics: joint angles → platform position. Inverse kinematics: platform position → joint angles. Additional Rz rotation for end-effector orientation.

**Serial DH robot (KUKA-LBR-iiwa-14-R820)** — serial chain with Denavit-Hartenberg parameters. Forward kinematics: joint angles → end-effector pose. Inverse kinematics: end-effector pose → joint angles (multiple solutions possible for redundant manipulators).

## 6. Coordinate system transformation

The application operates with two coordinate systems:

- **Backend coordinates** — millimeters, Z-up convention (X-forward, Y-left, Z-up). Industrial robotics convention.
- **Three.js coordinates** — meters, Y-up convention (X-right, Y-up, Z-backward). Graphics convention.

The transformation is centralized in the model's `getPartOrientations()` method:

- Units: mm → meters (divide by 1000).
- Axes: Z-up → Y-up (swap Y and Z, negate new Z).

Centralizing the transform in the model layer keeps the renderer backend-agnostic. The renderer applies orientations to meshes without knowledge of the source coordinate system.

## 7. Telemetry-to-render pipeline

Position data flows from the controller to the visualization through two decoupled paths:

### High-rate render path

```text
Controller telemetry stream
  -> TelemetryService validates packet (sequence, timestamp, quality)
  -> writes to latest-frame buffer (Float64Array or immutable frame object)
  -> Three.js requestAnimationFrame loop samples latest valid frame
  -> if frame sequence changed since last render:
       RobotModel.getPartOrientations(frame.position)
       apply incremental mesh transforms
  -> render scene
```

The render loop samples at display cadence (up to 60 FPS), independent of network delivery. Kinematics run only when the sampled pose changes. Intermediate frames between renders are coalesced; the renderer always sees the latest valid frame. No Svelte component update occurs per telemetry packet.

### Reactive UI path

```text
Telemetry frame
  -> threshold/change detector (position delta > 0.1mm, alarm transition, servo change)
  -> telemetryStore and deviceStore projections
  -> jog cards, position readouts, alarm badges, charts update reactively
```

The Svelte component tree updates only for operator-visible changes. The render buffer and the reactive path consume the same telemetry feed but at different cadences and through different mechanisms.

### Data source abstraction

The pipeline abstracts the data source. Live mode and simulation mode feed the same `telemetryStore` through `updateStatus()`; the visualization pipeline receives `RobotPosition` objects and computes orientations regardless of origin.

```text
Live:       Controller -> TelemetryService -> telemetryStore -> render buffer + reactive path
Simulation: Sim generator -> TelemetryService -> telemetryStore -> render buffer + reactive path
```

## 8. Latest-frame buffer and render decoupling

The latest-frame buffer is the decoupling point between telemetry acquisition and rendering:

- **Ownership** — `TelemetryService` writes the buffer; the render loop reads it.
- **Structure** — `Float64Array` or immutable frame object holding the newest valid position, sequence, and timestamp.
- **Sampling** — the render loop reads the buffer on each `requestAnimationFrame`; if the sequence has not changed, it skips kinematics and reuses the previous transforms.
- **Coalescing** — intermediate frames between renders are discarded; the renderer sees the latest.
- **No reactivity** — the buffer is not a Svelte store and does not trigger component updates.

A `SharedArrayBuffer` is an optional later optimization for zero-copy sharing between the telemetry worker and the render loop. It requires cross-origin isolation and deliberate memory ownership; it is not a prerequisite for the architecture.

The current implementation gates Viz3D redraws on `positionUpdatedAt` (set by the position timer). The target replaces this gate with the latest-frame buffer: the render loop samples continuously, and `positionUpdatedAt` becomes an internal telemetry timestamp rather than a render trigger.

## 9. Render loop rules

- `requestAnimationFrame` runs independently of RPC/stream cadence.
- Kinematics compute only when the sampled pose changes (sequence check).
- Scene graph objects update incrementally; models are not rebuilt per frame.
- Asset loading and model switching are asynchronous.
- Geometry, material, texture, observer, and animation-frame resources are disposed explicitly on model change or unmount.
- Resize and camera interaction use one-shot renders when continuous position tracking is off.
- Unit and coordinate transforms are centralized in the model layer.
- The renderer consumes the latest telemetry frame; observed position lives in `telemetryStore`, execution authority in the controller.

## 10. Resource lifecycle

The renderer implements explicit resource cleanup to prevent WebGL memory leaks:

- **Geometry disposal** — all mesh geometries disposed when models change.
- **Material disposal** — materials disposed to free GPU resources.
- **Texture disposal** — textures released on model switch.
- **Event listener cleanup** — resize observers removed on unmount.
- **Render loop cancellation** — animation frames cancelled on component destruction.

Resource disposal happens when switching models or unmounting the component. Failure to dispose causes GPU memory leaks that accumulate over time. `RobotModel.dispose()` is the contract; `roboVizStore.disposeModel()` orchestrates it.

Model switching follows the configuration reset lifecycle (see [07-configuration-lifecycle.md](./07-configuration-lifecycle.md) §8): a structural config change that selects a new model disposes the old model, loads the new one, and reinitializes the scene. Runtime model hot-swapping outside the reset lifecycle is not required.

## 11. Model loading flow

`RobotLoader` manages model instantiation and asset loading:

```text
Step 1: Configuration extraction
  -> Extract model name from controller config (config.groups[0].model_name or config.model)
  -> Validate against supported models
  -> Fall back to default model if invalid

Step 2: Model instantiation
  -> Create model instance via factory pattern
  -> Pass configuration to model constructor
  -> Initialize kinematics engine

Step 3: Asset loading
  -> Load GLTF files for all robot parts (async, non-blocking)
  -> Apply materials and transformations
  -> Build Three.js scene graph
  -> Cache assets for subsequent loads

Step 4: Store integration
  -> Register model with roboVizStore
  -> Start position tracking via TelemetryService
  -> Begin visualization updates
```

Typical load time is 1–3 seconds depending on model complexity. Loading failures trigger error states with clear messages. Assets are cached to prevent redundant loads when switching between visualization modes.

## 12. Extension points

Adding a new robot type requires implementing four components without modifying core services:

1. **Define configuration type** — robot-specific parameters, kinematics constants, physical constraints.
2. **Create parts definition** — GLTF/GLB files, part hierarchy, naming convention, materials.
3. **Implement kinematics** — forward kinematics, inverse kinematics (if applicable), part orientation computation.
4. **Create model implementation** — `RobotModel` interface, orchestrating config/parts/kinematics, asset loading, disposal.
5. **Register in RobotLoader** — add to supported models list, add factory case, update configuration validation.

Each robot type is isolated; core services remain robot-agnostic. Testing is straightforward: each component is testable independently. The current limitation of two supported models (Adeeb-D1000Z, KUKA-LBR-iiwa) is a content gap, not an architectural one; a third model validates extensibility.

## 13. roboVizStore

`roboVizStore` is the visualization state facade:

```ts
interface RoboVizStore {
  currentModel(): RobotModel | null;
  modelName(): string | null;
  loadModel(input: ModelInput): Promise<RobotModel>;
  disposeModel(): void;
  currentPosition(): RobotPosition | null;
  partOrientations(): RobotPartOrientations;
  selectedGroupIndex(): number;
  setSelectedGroupIndex(idx: number): void;
  startPositionTracking(): void;   // delegates to TelemetryService
  stopPositionTracking(): void;    // delegates to TelemetryService
  reset(): void;
}
```

`roboVizStore` combines the model store with `telemetryStore` position. It delegates position tracking lifecycle to `TelemetryService` (reference-counted ownership). `partOrientations()` is derived from `currentPosition()` using the active model's kinematics. On a structural config change, `reset()` disposes the model and clears projections; the coordinated reset sequence reloads the model from the new configuration.

## 14. Cross-references

- [01-macro-architecture.md](./01-macro-architecture.md) — overview and index
- [04-telemetry-architecture.md](./04-telemetry-architecture.md) — latest-frame buffer, telemetry feed, thresholded publication
- [05-hmi-data-layer.md](./05-hmi-data-layer.md) — roboVizStore, telemetryStore, reactive isolation
- [07-configuration-lifecycle.md](./07-configuration-lifecycle.md) — model selection, structural reset, disposal/reload
- [06-service-architecture.md](./06-service-architecture.md) — RobotLoader, TelemetryService
- [08-workcell-domain.md](./08-workcell-domain.md) — workcell frames and coordinate contexts
- [10-scripting-and-jobs.md](./10-scripting-and-jobs.md) — trajectory preview, sim-to-real kinematics parity
