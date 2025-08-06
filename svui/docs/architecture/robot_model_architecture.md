# Robot Model Information Architecture

## Overview

This document provides a comprehensive analysis of how robot model information is managed throughout the application. The architecture demonstrates a well-designed system with clear separation of concerns, robot-agnostic services, and extensible model-specific implementations.

## Architecture Components

### 1. Configuration Layer

#### 1.1 Configuration Sources
The application supports multiple configuration sources:

```typescript
// Main configuration loaded from:
// 1. Server-side controller (live mode) - src/lib/data/delta_config.yaml
// 2. Default configuration (simulation mode) - src/lib/config/default_config.json
```

**Configuration Structure:**
- **Robot Model Name**: Specified in `groups[].group_type.Delta.model_name` or `groups[].model_name`
- **Kinematics Parameters**: Stored in `groups[].group_type.Delta.*` 
- **Physical Limits**: Defined in `groups[].world_limits_type`
- **Hardware Mapping**: Axis indices in `groups[].axs_idx_vec`

#### 1.2 Configuration Store
**Location**: `src/lib/stores/controller.ts`

```typescript
interface ControllerState {
    configuration: Controller | null;          // Active robot configuration
    originalConfiguration: Controller | null;  // Original state for change detection
    configVersion: string | null;              // Version identifier
    configurationError: string | null;         // Error handling
}
```

**Key Functions:**
- `loadDefaultConfig()`: Loads simulation configuration
- `loadFromServer()`: Fetches live controller configuration
- `writeToServer()`: Persists configuration changes

### 2. Robot Model Loading Architecture

#### 2.1 Model Type Resolution
**Location**: `src/lib/components/panels/sim3d/sim3d.svelte`

```typescript
function getRobotModelName(): RobotModelType {
    const config = $controller.configuration;
    if (config?.model && robotLoader.isModelSupported(config.model)) {
        return config.model as RobotModelType;
    }
    return 'ARC1000'; // Default fallback
}
```

The system extracts model name from configuration and validates it against supported models.

#### 2.2 Robot Loader Service
**Location**: `src/lib/services/robot_loader.ts`

```typescript
export class RobotLoader {
    // Unified model loading
    async loadModel(modelName: RobotModelType): Promise<RobotModel<any>>
    
    // Model validation
    isModelSupported(modelName: string): boolean
    
    // Factory pattern (currently basic switch)
    private async createModel(modelName: RobotModelType): Promise<RobotModel<any>>
}
```

**Supported Models**: Currently `'ARC1000'` with extensible architecture for additional models.

### 3. Robot Model Components

#### 3.1 Configuration Component
**Location**: `src/lib/robo_models/ARC1000/ARC1000_config.ts`

```typescript
export const ARC1000Config: RobotConfig = {
    modelId: 'ARC1000',
    displayName: 'ARC1000 Delta Robot',
    version: '1.0.0',
    units: 'meters',
    params: {
        // Physical constraints
        maxReach: 1.2,
        maxPayload: 5,
        dof: 3,
        jointLimits: [[-45, 45], [-45, 45], [-45, 45]],
        
        // Delta-specific kinematics parameters
        baseRadius: 0.255,
        upperArmLength: 0.415,
        lowerArmLength: 0.808,
        // ... additional parameters
    }
};
```

#### 3.2 3D Parts Component
**Location**: `src/lib/robo_models/ARC1000/ARC1000_parts.ts`

```typescript
export const ARC1000Parts: RobotParts = {
    partsId: 'ARC1000_standard',
    version: '1.0.0',
    models: {
        base: { path: UpperPlateGltf, scale: [1, 1, 1] },
        platform: { path: LowerPlateGltf, scale: [1, 1, 1] },
        upperArm1: { path: UpperArmGltf, scale: [1, 1, 1] },
        // ... individual 3D model files for each part
    },
    materials: {
        // PBR material definitions for each part
    }
};
```

**3D Asset Management:**
- GLB files imported as Vite static assets
- Configurable scales and offsets per part
- Material definitions for visual customization

#### 3.3 Kinematics Component
**Location**: `src/lib/robo_models/ARC1000/ARC1000_kinematics.ts`

```typescript
export class ARC1000Kinematics {
    private readonly params: ARC1000Params;
    
    // Core calculations
    private calcBaseJointPositions(): Vector3[]
    private calcJointPosFromAngles(jointAngles: number[]): Vector3[]
    private calcUpperArmOrientations(jointAngles: number[]): Orientation[]
    private calcLowerArmOrientations(armJoints: Vector3[], eep: Vector3): Orientation[]
    
    // Public interface
    public updateState(jointAngles: number[], eep: Vector3, rzAngle: number): void
    public getOrientations(jointAngles: number[], eep: Vector3, rzAngle: number): ARC1000PartOrientations
}
```

**Mathematical Functions:**
- Forward kinematics: joint angles → end effector position
- Inverse kinematics: end effector position → joint angles
- Part orientation calculations for 3D visualization

#### 3.4 Unified Model Implementation
**Location**: `src/lib/robo_models/ARC1000/ARC1000_model.ts`

```typescript
export class ARC1000RobotModel implements RobotModel<IARC1000Pos> {
    // Position tracking methods
    updatePosition(pos: IGenericRobotPos<IARC1000Pos>): void
    getCurrentPosition(): IGenericRobotPos<IARC1000Pos> | null
    extractSpecificParams(rawData: any): IARC1000Pos
    
    // 3D visualization methods (placeholder - needs implementation)
    async loadAssets(): Promise<void>
    getObject3D(): Group
    updateKinematics(state: RobotState): void
    updateVisuals(): void
}
```

### 4. Robot State Management

#### 4.1 Generic Position Interface
**Location**: `src/lib/robo_models/interfaces/robot_model.ts`

```typescript
export interface IGenericRobotPos<TSpecific = {}> {
    worldPos: [number, number, number];     // World coordinates [x, y, z]
    jointAngles: number[];                  // Joint angles in degrees
    velocity?: number;                      // Linear velocity
    speed?: number;                         // Movement speed
    timestamp: number;                      // Update timestamp
    specificParams: TSpecific;              // Robot-specific parameters
}
```

#### 4.2 Robot-Specific Parameters
**Location**: `src/lib/stores/robotState.ts`

```typescript
export interface IARC1000Pos {
    Rz: number; // Rotation around Z-axis specific to ARC1000
}

type ARC1000RobotPos = IGenericRobotPos<IARC1000Pos>;
```

#### 4.3 State Store Management
**Location**: `src/lib/stores/sim3d.ts`

```typescript
interface UnifiedStoreState {
    currentModel: RobotModel<any> | null;    // Active robot model instance
    modelName: string | null;                // Current model name
    selectedGroupIndex: number;              // Active axis group
    isActive: boolean;                       // System activation state
}
```

### 5. Position Updating Architecture

#### 5.1 Generic Position Updater
**Location**: `src/lib/services/generic-position-updater.ts`

```typescript
export class GenericPositionUpdater<TSpecific = {}> {
    private robotModel: RobotModel<TSpecific>;
    private config: PositionUpdaterConfig;
    
    // Data source selection
    private async updatePosition(): Promise<void> {
        if (get(isSimulation)) {
            await this.updateFromSimulation();
        } else if (get(isConnected)) {
            await this.updateFromLiveController();
        }
    }
}
```

**Data Sources:**
- **Simulation Mode**: Gets position from `robotModel.getNextSamplePosition()`
- **Live Mode**: Fetches from `motionService.groupGetPosition(groupIndex)`

#### 5.2 Position Data Flow

```mermaid
graph TB
    A[Configuration] --> B[Model Name Extraction]
    B --> C[Robot Loader]
    C --> D[Model Instance Creation]
    D --> E[Position Updater]
    
    E --> F{Data Source}
    F -->|Simulation| G[getNextSamplePosition]
    F -->|Live| H[motionService.groupGetPosition]
    
    G --> I[Position Processing]
    H --> I
    I --> J[Robot Model Update]
    J --> K[Store Update]
    K --> L[UI Reactivity]
```

### 6. 3D Visualization Integration

#### 6.1 Sim3D Store
**Location**: `src/lib/stores/sim3d.ts`

```typescript
const store: RobotStore = {
    // Model lifecycle
    async loadModel(modelName: string): Promise<RobotModel<any>>
    getCurrentModel(): RobotModel<any> | null
    
    // Position management
    getCurrentPosition(): IGenericRobotPos<any> | null
    startPositionTracking(): void
    stopPositionTracking(): void
    
    // 3D visualization
    get3DModel(): RobotModel<any> | null
}
```

#### 6.2 Renderer Integration
**Location**: `src/lib/components/panels/sim3d/sim3d.svelte`

```typescript
// Initialize 3D environment
const modelName = getRobotModelName();
robotModel = await sim3dStore.initializeModel(modelName);
renderer.setRobotModel(robotModel);

// Position updates drive visual updates
positionUpdater.start(); // Updates robot model
renderer.startRendering(); // Renders visual changes
```

## Robot-Agnostic Design Principles

### 1. Interface-Based Architecture

All robot models implement the unified `RobotModel<TSpecific>` interface:
- **Generic Methods**: Common across all robots (`updatePosition`, `loadAssets`, etc.)
- **Type Parameters**: Allow robot-specific customization (`TSpecific` for position parameters)
- **Extensible**: New robot models can be added without changing core services

### 2. Configuration-Driven Model Selection

```typescript
// Robot model determination is configuration-driven
const modelName = config?.model || 'ARC1000';
const robotModel = await robotLoader.loadModel(modelName);
```

### 3. Layered Service Architecture

```typescript
// Core services work with any robot model
GenericPositionUpdater<TSpecific>  // Model-agnostic position tracking
RobotLoader                        // Model-agnostic loading
sim3dStore                        // Model-agnostic state management

// Model-specific implementations
ARC1000RobotModel                 // ARC1000-specific logic
ARC1000Kinematics                 // ARC1000-specific calculations
ARC1000Config                     // ARC1000-specific parameters
```

### 4. Data Source Abstraction

The position updater abstracts data sources:
- **Interface**: Same update methods regardless of source
- **Implementation**: Different data fetching based on mode
- **Processing**: Robot-specific parameter extraction

## Initialization Flow

### 1. Application Startup
**Location**: `src/lib/services/app-initializer.ts`

```typescript
export async function initializeApplication(config?: InitializationConfig): Promise<boolean> {
    // 1. Server connection (if not simulation)
    if (!get(isSimulation)) {
        await serverStore.checkConnection();
    }
    
    // 2. Configuration loading
    if (!get(isSimulation)) {
        await controller.loadFromServer();
    } else {
        controller.loadDefaultConfig();
    }
    
    // 3. Model initialization
    const modelType = config?.defaultModelType || 'ARC1000';
    // Initialize robot models based on configuration
}
```

### 2. Sim3D Component Initialization

```typescript
// Extract model name from configuration
const modelName = getRobotModelName();

// Load unified robot model
robotModel = await sim3dStore.initializeModel(modelName);

// Initialize 3D renderer
renderer.setRobotModel(robotModel);

// Start position tracking
if (autoUpdate) {
    sim3dStore.startPositionTracking();
}
```

## Current Limitations & Implementation Gaps

### 1. Missing Components

1. **ARC1000PartOrientations Interface**: Referenced but not defined
2. **Complete 3D Integration**: ARC1000 model has placeholder 3D methods
3. **getRobotModel Function**: Missing from sim3d store (noted in architecture review)

### 2. Dual Model Systems

Currently there are two separate systems:
- **Position Tracking Models**: `ARC1000RobotModel` (functional)
- **3D Visualization Models**: Partial implementation

### 3. Legacy Store Updates

Position updater still updates legacy stores for backward compatibility:
```typescript
// Also update the legacy store for backward compatibility
this.updateLegacyStore(position);
```

## Extension Points for New Robot Models

### 1. Add New Model Type

```typescript
// 1. Add to supported types
export type RobotModelType = 'ARC1000' | 'NEW_ROBOT';

// 2. Create model components
src/lib/robo_models/NEW_ROBOT/
  ├── NEW_ROBOT_config.ts
  ├── NEW_ROBOT_parts.ts
  ├── NEW_ROBOT_kinematics.ts
  └── NEW_ROBOT_model.ts

// 3. Register in loader
case 'NEW_ROBOT':
    return new NewRobotModel();
```

### 2. Define Robot-Specific Types

```typescript
interface INewRobotPos {
    customParam1: number;
    customParam2: string;
}

type NewRobotPos = IGenericRobotPos<INewRobotPos>;
```

### 3. Implement Required Interfaces

```typescript
export class NewRobotModel implements RobotModel<INewRobotPos> {
    // Implement all required methods
    // Position tracking + 3D visualization
}
```

## Conclusion

The robot model information architecture demonstrates excellent design principles:

✅ **Strengths:**
- Clear separation of concerns
- Robot-agnostic core services
- Configuration-driven model selection
- Extensible architecture for new robot types
- Type-safe implementations with TypeScript

⚠️ **Areas for Improvement:**
- Complete 3D visualization implementation
- Unify dual model systems
- Remove legacy compatibility code
- Add missing interface definitions

The architecture provides a solid foundation for multi-robot support with minimal changes to core services when adding new robot models. 