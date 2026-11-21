# Robot Model System Architecture

The application implements a modular robot model system that supports multiple robot types through a unified interface. This architecture separates model configuration, 3D visualization, kinematics computation, and state management into distinct components.

## System Overview

The robot model system consists of four primary components that work together to provide robot-agnostic visualization and control:

**Configuration Component** — Defines robot-specific parameters (dimensions, limits, kinematics constants). Configuration is loaded from the controller configuration file.

**Parts Component** — Maps robot parts to 3D model files (GLTF/GLB). Defines part hierarchy, materials, and visual properties.

**Kinematics Component** — Implements forward and inverse kinematics algorithms. Computes part orientations from joint positions.

**Model Component** — Implements the `RobotModel` interface. Orchestrates configuration, parts, and kinematics into a unified API.

This separation enables:
- Adding new robot types without changing core services
- Testing kinematics independently of visualization
- Reusing visualization code across different robots
- Swapping robot models at runtime

## Configuration Component

The configuration component defines robot-specific parameters that drive kinematics and visualization. Configuration is stored in the controller configuration file and loaded at startup.

**Configuration Structure:**
- Model identification (modelId, manufacturer, serial number)
- Physical constraints (max reach, max payload, degrees of freedom)
- Kinematics parameters (DH parameters for serial robots, arm lengths for delta robots)
- Visualization settings (camera position, workspace display)

**Configuration Sources:**
- Live mode: Configuration loaded from robot controller via API
- Simulation mode: Configuration loaded from default config file
- Runtime: Configuration can be updated through Settings panel

**Configuration Validation:**
- Configuration is validated against model requirements
- Missing or invalid parameters trigger error states
- Validation happens before model instantiation

See [Controller Config Schema](../reference/controller-config-schema.md) for the complete configuration structure.

## Parts Component

The parts component maps robot parts to 3D model files and defines visual properties. Each robot model has a parts definition that specifies:

**Part Inventory:**
- List of robot parts (base, arms, platform, end effector, etc.)
- GLTF/GLB file paths for each part
- Scale factors and position offsets
- Part hierarchy (parent-child relationships)

**Material Definitions:**
- PBR material properties (color, metalness, roughness)
- Texture mappings (optional)
- Visual customization per part

**Part Naming Convention:**
- Parts are named consistently across the codebase
- Names match GLTF scene node names
- Names are used for kinematics-to-visualization mapping

**Asset Loading:**
- GLTF files are loaded asynchronously via Three.js GLTFLoader
- Assets are cached to prevent redundant loads
- Missing assets trigger error states with clear messages

## Kinematics Component

The kinematics component implements robot-specific algorithms for computing part orientations from joint positions. This is the mathematical core of the robot model system.

**Kinematics Types:**

**Delta Robot (Adeeb-D1000Z):**
- Parallel kinematics with three arms
- Forward kinematics: joint angles → platform position
- Inverse kinematics: platform position → joint angles
- Additional RZ rotation for end effector orientation

**Serial DH Robot (KUKA-LBR-iiwa):**
- Serial chain with Denavit-Hartenberg parameters
- Forward kinematics: joint angles → end effector pose
- Inverse kinematics: end effector pose → joint angles
- Multiple solutions possible (redundant manipulator)

**Kinematics Interface:**
```
interface Kinematics {
  computeForwardKinematics(jointAngles: number[]): RobotPosition
  computeInverseKinematics(position: RobotPosition): number[]
  computePartOrientations(jointAngles: number[]): Map<string, Orientation>
}
```

**Mathematical Precision:**
- Kinematics use floating-point arithmetic
- Coordinate transformations handle unit conversions (mm ↔ m)
- Orientation calculations use quaternions for numerical stability
- Singularities are detected and reported

**Performance Considerations:**
- Kinematics computations complete in < 1ms
- Computations happen on main thread (not Web Worker)
- Results are cached when inputs don't change
- No external dependencies (pure TypeScript implementation)

## Model Component

The model component implements the `RobotModel` interface, orchestrating configuration, parts, and kinematics into a unified API. This is the primary interface used by the visualization pipeline and other services.

**RobotModel Interface:**
```
interface RobotModel {
  modelId: string
  config: RobotConfig
  
  loadAssets(): Promise<void>
  getObject3D(): THREE.Object3D
  getPartOrientations(position: RobotPosition): Map<string, Orientation>
  getDefaultPosition(): RobotPosition
  dispose(): void
}
```

**Model Responsibilities:**
- Load 3D assets (GLTF files) via Parts component
- Initialize kinematics engine with Configuration
- Compute part orientations from position data
- Manage Three.js scene graph
- Handle resource cleanup on disposal

**Model Lifecycle:**
1. **Instantiation** — Model created by RobotLoader with configuration
2. **Asset Loading** — GLTF files loaded asynchronously
3. **Scene Setup** — Three.js objects created and positioned
4. **Active Use** — Model provides orientations to visualization
5. **Disposal** — Resources cleaned up when model changes

**Stateless Design:**
Models are stateless — they do not store position data. Position is managed by the [controller status store](../reference/store-apis.md#controllerstatus) and passed to the model on each update. This design:
- Prevents state duplication
- Enables multiple models to share position data
- Makes models testable in isolation
- Simplifies model switching

See [Robot Model Types](../reference/robot-model-types.md) for the complete interface definition.

## Model Loading Flow

Robot models are loaded through the `RobotLoader` service, which manages model instantiation and asset loading. The loading flow:

**Step 1: Configuration Extraction**
- Read the selected `Group` from controller configuration
- Use the group's `group_type` and group-level `model_name` as the model input
- Validate the configured model name and its parameter block before construction

**Step 2: Model Instantiation**
- Create model instance via factory pattern
- Convert the selected group's parameters into the model's internal units and pass them to the constructor
- Initialize kinematics engine

**Step 3: Asset Loading**
- Load GLTF files for all robot parts
- Apply materials and transformations
- Build Three.js scene graph

**Step 4: Store Integration**
- Register model with RoboViz store
- Start position tracking via `runtime.startTracking()`
- Begin visualization updates

**Loading Performance:**
- Asset loading is asynchronous (non-blocking)
- Typical load time: 1-3 seconds (depends on model complexity)
- Assets are cached for subsequent loads
- Loading failures trigger error states

**Model Switching:**
- Users can switch robot models through Settings panel
- Old model is disposed (resources cleaned up)
- New model is loaded with new configuration
- Visualization updates seamlessly

## Position Updating Architecture

Position data flows from the backend to the visualization through a well-defined pipeline. This pipeline supports both live and simulation modes.

**Live Mode Flow:**
1. Backend controller provides real-time position data
2. `runtime` store polls backend every 200ms (production) and calls `controllerStatus.updateStatus()`
3. `controllerStatus` store derives position from status data
4. RoboViz store derives part orientations using model kinematics
5. Viz3D renderer applies orientations to 3D scene
6. Three.js renders updated visualization

**Simulation Mode Flow:**
1. Simulation generates sample position data
2. Position data fed to `controllerStatus` store via `updateStatus()`
3. Same pipeline as live mode from step 3 onward

**Data Source Abstraction:**
The position updating system abstracts the data source (live vs simulation). The visualization pipeline doesn't know or care where position data comes from — it just receives `RobotPosition` objects and computes orientations.

**Update Frequency:**
- Production: 200ms polling interval (5 FPS)
- Development: 1000ms polling interval (1 FPS)
- Render loop: 60 FPS (independent of update frequency)

**Performance Optimization:**
- Position updates are batched to prevent excessive re-renders
- Kinematics computations are cached when inputs don't change
- Three.js scene graph is updated incrementally (not rebuilt)
- Render loop uses requestAnimationFrame for smooth animation

See [Interval Config](../reference/interval-config.md) for polling interval details.

## Extension Points for New Robot Models

The robot model system is designed for extensibility. Adding a new robot type requires implementing four components without modifying core services.

**Step 1: Define Configuration Type**
- Create configuration interface for new robot
- Define kinematics parameters
- Specify physical constraints

**Step 2: Create Parts Definition**
- Prepare GLTF/GLB files for all robot parts
- Define part hierarchy and naming convention
- Specify materials and visual properties

**Step 3: Implement Kinematics**
- Implement forward kinematics algorithm
- Implement inverse kinematics algorithm (if applicable)
- Implement part orientation computation

**Step 4: Create Model Implementation**
- Implement `RobotModel` interface
- Orchestrate configuration, parts, and kinematics
- Handle asset loading and disposal

**Step 5: Register in RobotLoader**
- Add model to supported models list
- Add factory case for model instantiation
- Update configuration validation

**Extension Example:**
```
src/lib/robo_models/NEW_ROBOT/
  ├── NEW_ROBOT_config.ts       // Configuration definition
  ├── NEW_ROBOT_parts.ts        // Parts and assets
  ├── NEW_ROBOT_kinematics.ts   // Kinematics algorithms
  └── NEW_ROBOT_model.ts        // Model implementation
```

**Benefits of This Design:**
- New robots can be added without changing core code
- Each robot type is isolated (no cross-contamination)
- Core services remain robot-agnostic
- Testing is straightforward (test each component independently)

## Current Limitations

The robot model system has several known limitations that require attention.

**Limitation 1: Incomplete 3D Integration**
Some models have placeholder 3D visualization methods:
- Delta model has partial implementation
- Serial DH model needs completion
- Asset loading not fully tested

**Impact:** Visualization may not work correctly for all models.

**Recommended Fix:** Complete 3D implementation for all models, add integration tests.

**Limitation 2: Dual Model Systems**
Historically, there were two separate model systems:
- Position tracking models (functional)
- 3D visualization models (incomplete)

**Impact:** Code duplication, inconsistent behavior.

**Recommended Fix:** Unify into single model system (in progress).

**Limitation 3: Legacy Store Updates**
Position updater still updates legacy stores for backward compatibility:
- Creates duplicate state
- Increases memory usage
- Complicates debugging

**Impact:** Reduced performance, harder maintenance.

**Recommended Fix:** Remove legacy store updates after migration complete.

**Limitation 4: Missing Interface Definitions**
Some interfaces are referenced but not defined:
- DeltaPartOrientations interface missing
- Some type definitions incomplete

**Impact:** TypeScript errors, reduced type safety.

**Recommended Fix:** Complete all interface definitions, add type tests.

**Limitation 5: Limited Robot Support**
Currently only two robot models are supported:
- Adeeb-D1000Z (Delta)
- KUKA-LBR-iiwa-14-R820 (Serial DH)

**Impact:** System not proven for other robot types.

**Recommended Fix:** Add third robot model to validate extensibility.

## Related Architecture

- [System Architecture](architecture.md) — Overall layer separation and data flow
- [3D Visualization Pipeline](3d-visualization-pipeline.md) — Rendering architecture
- [State Management](state-management.md) — Store architecture and position tracking
- [Robot Model Types](../reference/robot-model-types.md) — Model interface definitions
- [Controller Config Schema](../reference/controller-config-schema.md) — Configuration structure
- [Interval Config](../reference/interval-config.md) — Update interval configuration
