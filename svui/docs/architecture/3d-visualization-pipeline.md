# 3D Visualization Pipeline Architecture

The application renders robot models in real-time using Three.js, implementing a stateless visualization pipeline that separates model loading, kinematics computation, and scene rendering.

## Rendering Architecture

The visualization system is built around the `Viz3dRenderer` class, which manages the complete Three.js scene lifecycle. The renderer creates and orchestrates:

- **Scene graph** — Container for all 3D objects including robot models and workspace elements
- **Camera system** — Perspective camera with orbit controls for user interaction
- **Render loop** — 60 FPS target using `requestAnimationFrame` with delta-time capping
- **Lighting** — Ambient and directional lights for proper material rendering
- **Coordinate helpers** — Axes helper for spatial reference

The renderer is instantiated by the `Viz3D` component and manages its own lifecycle, including resize handling and resource cleanup.

## Model Loading Strategy

Robot models are loaded through the [RobotLoader](../reference/store-apis.md#robotloader) service, which implements a factory pattern for creating model instances. The loading process follows these stages:

1. **Model instantiation** — Pass the selected controller `Group` to `RobotLoader`; its `group_type` and group-level `model_name` select and configure the model
2. **Asset loading** — Fetch GLTF files from static assets
3. **Scene graph construction** — Parse GLTF scene and extract part meshes
4. **Material application** — Apply material properties from model configuration

**Design Decision:** Models are loaded asynchronously to prevent blocking the UI. A model is recreated when loaded so updated parameters from the selected group are applied.

## Stateless Model Design

Robot models implement the `RobotModel` interface with a stateless architecture. Models provide visualization and kinematics capabilities but do not store position state.

**Architectural Principle:** Position state is owned by the [controller status store](../reference/store-apis.md#controllerstatus), not by the model. This separation enables:

- Multiple models to share the same position data
- Models to be tested in isolation
- Clean separation between visualization and state management

Models expose three key capabilities:
- `loadAssets()` — Load 3D geometry and materials
- `getObject3D()` — Return the Three.js scene graph root
- `getPartOrientations(position)` — Compute part transforms from position data

## Kinematics Computation

When position data changes, the visualization pipeline recomputes part orientations through the model's kinematics engine:

**Flow:**
1. The `runtime` store polls `getStatusInst` and calls `controllerStatus.updateStatus()` with fresh data
2. `controllerStatus.currentPosition` is derived reactively from the updated status (see [Telemetry Types](../reference/telemetry-types.md))
3. The roboViz store derives part orientations from position using the model's kinematics
4. The renderer applies transforms to part meshes
5. Three.js renders the updated scene

For the Delta robot, kinematics are computed using inverse kinematics equations that map joint angles to platform position and orientation. For serial DH robots, Denavit-Hartenberg parameters define the transformation chain.

## Coordinate System Transformation

The application operates with two coordinate systems:

- **Backend coordinates** — Millimeters, Z-up convention (X-forward, Y-left, Z-up)
- **Three.js coordinates** — Meters, Y-up convention (X-right, Y-up, Z-backward)

The transformation happens in the model's `getPartOrientations()` method, converting:
- Units: mm → meters (divide by 1000)
- Axes: Z-up → Y-up (swap Y and Z, negate new Z)

**Design Rationale:** The backend uses industrial robotics conventions, while Three.js uses graphics conventions. The transformation is centralized in the model layer to keep the renderer backend-agnostic.

## Resource Management

The renderer implements explicit resource cleanup to prevent WebGL memory leaks:

- **Geometry disposal** — All mesh geometries are disposed when models change
- **Material disposal** — Materials are disposed to free GPU resources
- **Event listener cleanup** — Resize observers are removed on unmount
- **Render loop cancellation** — Animation frames are cancelled on component destruction

**Critical Constraint:** Resource disposal must happen when switching models or unmounting the component. Failure to dispose resources causes GPU memory leaks that accumulate over time.

## Telemetry Integration

The visualization subscribes to position updates through a reactive chain. The `runtime` store (system layer) manages a dual-timer polling system that writes status data into `controllerStatus` (controller layer). Components then reactively derive positions, orientations, and scene transforms from that data.

The runtime store implements two mutually exclusive polling modes:

- **Automatic status mode:** 5000ms interval; updates health, alarms, servo state, and the stored position without triggering Viz3D motion redraws. This mode runs continuously once started and cannot be stopped by the user.
- **Position mode:** 200ms in production/build/release and 1000ms in development/test; updates the same full status data and emits `positionUpdatedAt` to gate Viz3D redraws. This mode is user-controlled.

When position tracking is enabled, the automatic status timer is paused to avoid redundant API calls. When position tracking stops, the status timer automatically resumes.

Viz3D only redraws when `positionUpdatedAt` changes, which only happens during position tracking mode. When position tracking is off, the 3D view keeps the last rendered pose. Static changes (theme, resize, camera interaction) use one-shot renders.

See [Interval Configuration](../reference/interval-config.md) for timing details.

**Design Trade-off:** Status information remains available in both modes because both timers use `getStatusInst()`, while Viz3D avoids redraw work for slow status-only updates. The mutual exclusion prevents redundant API calls when high-frequency position tracking is active.

## Related Architecture

- [System Architecture](architecture.md) — Overall layer separation and data flow
- [State Management](state-management.md) — Reactive state architecture
- [Robot Model Types](../reference/robot-model-types.md) — Model interface definitions
