# Robot Model Visualization Architecture

## Overview

This document outlines the architecture of the robot model loading and 3D visualization system in the robot controller frontend. The system follows a layered approach with clear separation of concerns between configuration management, model loading, and visualization rendering.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        UI Layer                                 │
├─────────────────────────────────────────────────────────────────┤
│  viz3d.svelte                                                   │
│  ├─ initializeSimulation()                                      │
│  ├─ Error handling & UI state                                   │
│  └─ Renderer lifecycle management                               │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Store Layer                                  │
├─────────────────────────────────────────────────────────────────┤
│  Controller Store                    RoboViz Store              │
│  ├─ Configuration management         ├─ Model state management  │
│  ├─ getRobotModelName()             ├─ Position management      │
│  └─ Config validation               └─ loadModel() orchestration│
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Service Layer                                 │
├─────────────────────────────────────────────────────────────────┤
│  RobotLoader Service                                            │
│  ├─ Model factory & registry                                   │
│  ├─ Model instance caching                                     │
│  └─ Model type validation                                      │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Model Layer                                   │
├─────────────────────────────────────────────────────────────────┤
│  ARC1000RobotModel                                             │
│  ├─ 3D Asset loading (GLB files)                               │
│  ├─ Kinematics calculations                                    │
│  ├─ Part management & transforms                               │
│  └─ Three.js integration                                       │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                 Rendering Layer                                 │
├─────────────────────────────────────────────────────────────────┤
│  Viz3dRenderer                                                 │
│  ├─ Three.js scene management                                  │
│  ├─ Part mesh mapping & transforms                            │
│  ├─ Animation loop & rendering                                │
│  └─ Camera controls & grid setup                              │
└─────────────────────────────────────────────────────────────────┘

## 3D Scene Setup and Part Addition Pipeline

### 1. Scene Initialization Flow

```typescript
// viz3d.svelte: initializeSimulation()
1. Create Viz3dRenderer instance with container and config
2. Get robot model name from controller.getRobotModelName()
3. Load model via roboVizStore.loadModel(modelName)
4. Setup robot visuals via renderer.setupRobotVisuals(model)
5. Mark initialization complete (isInitialized = true)
```

### 2. Model Loading Chain

```typescript
// roboVizStore.loadModel() → model.loadModel() → robotLoader.loadModel()
1. Dispose any existing model
2. Create new model instance (e.g., ARC1000RobotModel)
3. Call model.loadAssets() to load GLB files
4. Update store state with loaded model
5. Apply default position via position.applyDefaultPosition()
```

### 3. 3D Scene Setup Process

```typescript
// Viz3dRenderer.setupRobotVisuals(model)
1. Get Three.js Group from model.getObject3D()
2. Map part names to meshes via mapPartMeshes(object3D)
3. Calculate default part orientations via model.getPartOrientations()
4. Apply orientations to parts via updateRobotVisuals(orientations)
5. Add object3D to scene's rootGroup
6. Set needsUpdate = true to trigger render
```

### 4. Part Mesh Mapping

```typescript
// Viz3dRenderer.mapPartMeshes(object3D)
- Traverses the object3D hierarchy
- Maps each named Group child to partMeshes Map<string, Group>
- Enables direct part access for transform updates
- Key data structure: this.partMeshes = new Map<string, Group>()
```

### 5. Scene Update and Rendering Pipeline

#### Position Updates
```typescript
// viz3d.svelte: $effect(() => { ... })
1. Watch roboVizStore.partOrientations() for changes
2. Call renderer.updateRobotVisuals(orientations) when updated
3. Apply transforms to individual part meshes
4. Set needsUpdate = true to trigger render frame
```

#### Rendering Loop
```typescript
// Viz3dRenderer.startRendering()
1. Start requestAnimationFrame loop
2. Check if needsUpdate or controlsNeedUpdate flags are set
3. Render main scene and axes helper overlay
4. Reset update flags after rendering
```

### 6. Key Control Variables

#### State Management
- `isInitialized`: Controls whether visualization is ready
- `isRunning.current`: Controls position tracking (not rendering)
- `needsUpdate`: Triggers render frame when scene changes
- `controlsNeedUpdate`: Triggers render when camera moves

#### Scene Structure
```typescript
// Three.js Scene Hierarchy
scene
├── rootGroup (contains robot model)
│   └── object3D (from model.getObject3D())
│       ├── part1 (Group with meshes)
│       ├── part2 (Group with meshes)
│       └── ...
├── gridHelper
└── ambientLight

// Separate axes overlay scene
axesScene
└── axesRootGroup
    └── axesHelper
```

#### Data Flow
```typescript
// Part Transform Pipeline
RobotPosition → model.getPartOrientations() → RobotPartOrientations → 
renderer.updateRobotVisuals() → partMesh.position/quaternion updates → 
needsUpdate = true → render frame
```

### 7. Rendering Decoupling

**Key Design Decision**: Rendering is decoupled from simulation state:
- **Rendering starts**: When `isInitialized` becomes true
- **Position tracking**: Only when `isRunning.current` is true
- **Static model visibility**: Always shown after initialization
- **Grid and axes**: Always visible regardless of model state

### 8. Error Handling and Fallbacks

- Model loading failures don't block renderer initialization
- Grid and axes remain visible even without robot model
- Graceful degradation when assets fail to load
- Retry mechanisms for failed initializations

### 9. Performance Considerations

- **Lazy rendering**: Only renders when `needsUpdate` flag is set
- **Part mesh caching**: Direct Map lookup for transform updates
- **Animation frame optimization**: Single RAF loop for all updates
- **Resource cleanup**: Proper disposal of Three.js objects

### 10. Debugging and Logging

Comprehensive logging system with prefixed categories:
- `[SETUP]`: Model and scene setup operations
- `[UPDATE]`: Part transform updates
- `[RENDER]`: Rendering loop activity
- `[HIERARCHY]`: Scene graph structure (when enabled)

This architecture ensures reliable 3D visualization with proper separation of concerns, error resilience, and performance optimization.
┌─────────────────────────────────────────────────────────────────┐
│                 Rendering Layer                                 │
├─────────────────────────────────────────────────────────────────┤
│  Viz3dRenderer                                                 │
│  ├─ Three.js scene management                                  │
│  ├─ Camera & lighting setup                                    │
│  ├─ Animation loop                                             │
│  └─ Robot visual integration                                   │
└─────────────────────────────────────────────────────────────────┘
```

## Configuration Flow

### 1. Configuration Sources
The system supports multiple configuration sources with a clear hierarchy:

- **Primary**: `delta_config.yaml` - Production configuration
- **Fallback**: `default_config.json` - Development/simulation configuration

### 2. Model Name Resolution
```typescript
// Controller Config Store
function getRobotModelName(): RobotModelType | null {
  if (!_configuration) return null;
  
  // Primary: Look for model_name in first group
  let modelName = _configuration.groups?.[0]?.model_name;
  
  // Fallback: Deprecated top-level model field
  if (!modelName) {
    modelName = _configuration.model;
  }
  
  // Validation
  if (!modelName || !robotLoader.isModelSupported(modelName)) {
    return null;
  }
  
  return modelName;
}
```

### 3. Configuration Structure
```yaml
# delta_config.yaml
groups:
  - axs_idx_vec: [0, 1, 2, 3]
    group_type: !Delta
      model_name: ARC1000  # ← Robot model specification
      base_radius: 255.0
      # ... other kinematics parameters
```

## Model Loading Pipeline

### 1. Initialization Trigger
```typescript
// viz3d.svelte
async function initializeSimulation() {
  const modelName = controller.getRobotModelName();
  if (!modelName) return;
  
  await roboVizStore.loadModel(modelName);
  // ... setup renderer
}
```

### 2. Store Orchestration
```typescript
// roboVizStore
async function loadModel(modelName: string) {
  const model = await modelStore.loadModel(modelName);
  // Apply default positioning
  return model;
}
```

### 3. Service Layer Processing
```typescript
// RobotLoader Service
async function loadModel(modelName: string): Promise<RobotModel> {
  // Check cache
  if (modelCache.has(modelName)) {
    return modelCache.get(modelName);
  }
  
  // Create new model instance
  const model = createModel(modelName);
  await model.loadAssets();
  
  // Cache and return
  modelCache.set(modelName, model);
  return model;
}
```

### 4. Asset Loading
```typescript
// ARC1000RobotModel
async function loadAssets(): Promise<void> {
  await this.load3DParts();
  this.setupKinematics();
}

async function load3DParts(): Promise<void> {
  const loader = new GLTFLoader();
  
  for (const [partName, config] of Object.entries(ARC1000_PARTS)) {
    const gltf = await loader.loadAsync(config.path);
    this.parts.set(partName, gltf.scene);
  }
}
```

## Visualization System

### 1. Renderer Architecture
The `Viz3dRenderer` manages the Three.js scene and provides the rendering context:

```typescript
class Viz3dRenderer {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  
  setupRobotVisuals(model: RobotModel) {
    // Add robot parts to scene
    // Setup lighting and materials
    // Configure animations
  }
}
```

### 2. Model Integration
Robot models implement a standard interface for visualization:

```typescript
interface RobotModel {
  loadAssets(): Promise<void>;
  updatePose(jointAngles: number[]): void;
  getVisualElements(): THREE.Object3D[];
  dispose(): void;
}
```

### 3. Real-time Updates
```typescript
// Position updates flow from controller → store → renderer
controller.position → roboVizStore.position → renderer.updateRobotPose()
```

## Key Components

### Configuration Management
- **File**: `stores/controller/config.svelte.ts`
- **Purpose**: Load, validate, and provide access to robot configuration
- **Key Methods**: `getRobotModelName()`, `loadDefaultConfig()`

### Model Loading Service
- **File**: `services/robot_loader.ts`
- **Purpose**: Factory for robot model instances with caching
- **Key Methods**: `loadModel()`, `isModelSupported()`

### Robot Model Implementation
- **File**: `robo_models/ARC1000/ARC1000_model.ts`
- **Purpose**: ARC1000-specific model with kinematics and 3D assets
- **Key Methods**: `loadAssets()`, `updatePose()`, `load3DParts()`

### Visualization Store
- **File**: `stores/roboViz/index.svelte.ts`
- **Purpose**: Unified state management for robot visualization
- **Key Methods**: `loadModel()`, position management

### 3D Renderer
- **File**: `components/panels/viz3d/viz3d.svelte`
- **Purpose**: Three.js integration and scene management
- **Key Methods**: `initializeSimulation()`, renderer lifecycle

## Asset Management

### 3D Model Assets
- **Location**: `/src/lib/assets/glb_files/ARC1000/`
- **Format**: GLB (binary glTF)
- **Parts**: Base, upper arms, lower arms, platform, end effector

### Part Configuration
- **File**: `robo_models/ARC1000/ARC1000_parts.ts`
- **Purpose**: Maps part names to GLB file paths and properties
- **Structure**: `{ [partName]: { path: string, ... } }`

## Error Handling

### Configuration Errors
- Missing model_name in configuration
- Invalid or unsupported model types
- Configuration validation failures

### Asset Loading Errors
- Missing GLB files
- Corrupted 3D assets
- Network/file system access issues

### Runtime Errors
- Renderer initialization failures
- Memory/performance constraints
- Invalid pose updates

## Performance Considerations

### Model Caching
- Robot models are cached after first load
- Assets remain in memory for quick access
- Disposal methods clean up Three.js resources

### Lazy Loading
- 3D assets loaded only when needed
- Progressive model initialization
- Async loading with proper error handling

### Memory Management
- Explicit disposal of Three.js objects
- Model instance reuse
- Asset cleanup on component unmount

## Debugging

### Enhanced Logging
- Detailed error messages in asset loading
- Configuration validation feedback
- Model loading progress tracking

### Common Issues
1. **"Failed to initialize model"** → Check configuration has model_name
2. **Asset loading failures** → Verify GLB file paths and accessibility
3. **Renderer errors** → Check WebGL support and canvas setup

## Future Enhancements

### Extensibility
- Plugin architecture for new robot models
- Dynamic model registration
- Runtime model switching

### Performance
- Asset streaming for large models
- Level-of-detail (LOD) rendering
- Web Worker integration for heavy computations

### Features
- Model animation system
- Interactive manipulation
- Real-time physics simulation
