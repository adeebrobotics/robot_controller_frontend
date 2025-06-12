# 3D Simulation Initialization & User Flow Documentation

## Overview

This document describes the complete user flow and initialization process for the 3D simulation display in the robot controller frontend. The system supports two distinct operating modes: **Simulation Mode** (offline development/testing) and **Connected Mode** (live robot control), each with different initialization sequences and store management patterns.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Main Application                         │
│  ┌─────────────────┐  ┌─────────────────┐                  │
│  │  Splash Screen  │  │   3D Sim Panel  │                  │
│  │   (Skippable)   │  │                 │                  │
│  └─────────────────┘  └─────────────────┘                  │
├─────────────────────────────────────────────────────────────┤
│                    Store Layer                              │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐           │
│  │ServerStore  │ │ Controller  │ │  Sim3DStore │           │
│  │             │ │   Store     │ │             │           │
│  └─────────────┘ └─────────────┘ └─────────────┘           │
├─────────────────────────────────────────────────────────────┤
│                   Services Layer                            │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐           │
│  │ Position    │ │ Robot       │ │ System      │           │
│  │ Updater     │ │ Loader      │ │ Service     │           │
│  └─────────────┘ └─────────────┘ └─────────────┘           │
└─────────────────────────────────────────────────────────────┘
```

## User Flow States

### Initial Application State

When the application starts:

```typescript
// Default store states
serverStore: {
  isSimulation: false,           // Default to server mode
  isConnected: false,
  is3DSimRunning: false,
  hasValidRobotModel: false,
  serverSystemStatus: 'unknown'
}

controller: {
  configuration: null,
  configVersion: null,
  configurationError: null
}

sim3dStore: {
  modelName: null,
  robotModel: null,
  selectedGroupIndex: 0
}
```

### Splash Screen Flow

The splash screen (`src/lib/components/splash/splash_screen.svelte`) orchestrates the initialization process:

#### 1. Mode Selection
- **Default**: Server mode (`isSimulation: false`)
- **User Toggle**: Can switch to simulation mode (`isSimulation: true`)

#### 2. Initialization Sequence

The splash screen manages several reactive states that control button availability:

```typescript
// Derived states control UI flow
const canConnect = $derived(!simulationMode && !isConnecting);
const canLoadConfig = $derived((simulationMode || connected) && !isLoadingConfig);
const canInitNetwork = $derived(connected && configLoaded && !networkInitialized && !isInitializingNetwork);
const canInitAxes = $derived(connected && networkInitialized && !axesInitialized && !isInitializingAxes);
const canClose = $derived((simulationMode && configLoaded) || serverReady);
```

## Simulation Mode Flow

### Step 1: Mode Selection
```typescript
// User toggles simulation mode
toggleSimulationMode(true) → serverStore.setSimulationMode(true)
```

**Store Updates:**
- `serverStore.isSimulation = true`
- Connection-related states reset
- Connect button becomes disabled

### Step 2: Configuration Loading
```typescript
// Load default configuration
readConfiguration() → controller.loadDefaultConfig()
```

**Process:**
1. Loads `src/lib/data/default_config.json`
2. Validates configuration structure
3. Updates controller store

**Store Updates:**
```typescript
controller: {
  configuration: defaultConfig,
  configVersion: 'default',
  configurationError: null
}
```

### Step 3: Splash Screen Closure
```typescript
closeSplashScreen() {
  serverStore.set3DSimRunning(true);
  initPositionUpdater();
  visible = false;
}
```

**Store Updates:**
- `serverStore.is3DSimRunning = true`
- Position updater service initialized
- Splash screen hidden

### Step 4: 3D Simulation Initialization

When the splash screen closes, the 3D simulation panel (`src/lib/components/panels/sim3d/sim3d.svelte`) initializes:

```typescript
// Triggered by showSplashScreen = false
initializeSimulation() {
  // 1. Create renderer
  renderer = new Sim3dRenderer(container, config);
  
  // 2. Get model name from configuration
  const modelName = getModelNameFromConfig(); // Defaults to 'ARC1000'
  
  // 3. Initialize model via store
  robotModel = await sim3dStore.initializeModel(modelName);
  
  // 4. Set up renderer
  renderer.setRobotModel(robotModel);
  
  // 5. Start rendering
  renderer.startRendering();
}
```

**Store Updates:**
```typescript
sim3dStore: {
  modelName: 'ARC1000',
  robotModel: RobotModelInstance,
  modelParams: { ...defaultParams }
}

serverStore: {
  hasValidRobotModel: true,
  robotModelName: 'ARC1000'
}
```

### Step 5: Position Updates (Simulation)

The position updater service starts automatically when:
- `serverStore.is3DSimRunning = true`
- `serverStore.hasValidRobotModel = true`

```typescript
// Position updater in simulation mode
updateFromSimulation() {
  const robotModel = await getModelInstance();
  const samplePos = robotModel.getNextSamplePosition();
  
  // Update robotState store with simulated position
  robotState.updatePosition(robotPos);
}
```

## Connected Mode Flow

### Step 1: Server Connection
```typescript
connectToServer() {
  // Initialize API with server details
  initServer({
    baseUrl: `http://${serverAddress}:${serverPort}`,
    timeout: 5000,
    simulationMode: false
  });
  
  // Attempt connection
  await serverStore.checkConnection();
}
```

**Store Updates:**
```typescript
serverStore: {
  isConnected: true,
  softwareVersion: "x.x.x",
  serverAddress: "localhost",
  serverPort: "5000",
  serverSystemStatus: 'idle'
}
```

### Step 2: Configuration Loading
```typescript
readConfiguration() → controller.loadFromServer()
```

**Process:**
1. Fetches configuration from robot controller
2. Validates received data
3. Updates controller store

**Store Updates:**
```typescript
controller: {
  configuration: serverConfig,
  configVersion: serverVersion,
  configurationError: null
}
```

### Step 3: System Initialization

#### Network Initialization
```typescript
initializeNetwork() {
  const response = await systemService.initNetwork();
  serverStore.setNetworkInitialized(true);
}
```

#### Axes Initialization
```typescript
initializeAxes() {
  const response = await systemService.initAxes();
  serverStore.setAxesInitialized(true);
}
```

**Store Updates:**
```typescript
serverStore: {
  isNetworkInitialized: true,
  isAxesInitialized: true,
  serverSystemStatus: 'ready'  // Derived from initialization states
}
```

### Step 4: 3D Simulation Initialization

Same process as simulation mode, but with live robot model:

```typescript
// Model name comes from server configuration
const modelName = getModelNameFromConfig(); // From server config
robotModel = await sim3dStore.initializeModel(modelName);
```

### Step 5: Position Updates (Connected)

```typescript
// Position updater in connected mode
updateFromLiveController() {
  const posResult = await motionService.groupGetPosition(groupIndex);
  
  // Update robotState store with live position data
  robotState.updatePosition(robotPos);
  
  // Update server heartbeat
  serverStore.updateHeartbeat();
}
```

## Store Initialization Dependencies

### Critical Store Dependencies for 3D Display

```mermaid
graph TD
    A[Application Start] --> B[ServerStore Init]
    B --> C{Mode Selection}
    C -->|Simulation| D[Load Default Config]
    C -->|Connected| E[Connect to Server]
    E --> F[Load Server Config]
    E --> G[Init Network]
    G --> H[Init Axes]
    D --> I[Close Splash Screen]
    F --> I
    H --> I
    I --> J[Set 3DSimRunning = true]
    J --> K[Initialize 3D Panel]
    K --> L[Load Robot Model]
    L --> M[Set hasValidRobotModel = true]
    M --> N[Start Position Updater]
    N --> O[3D Simulation Active]
```

### Store State Flow

#### ServerStore State Transitions
```typescript
// Initial → Simulation Mode
'unknown' → setSimulationMode(true) → 'unknown' (but isSimulation = true)

// Initial → Connected Mode
'unknown' → checkConnection() → 'idle' → initNetwork() → 'idle' → initAxes() → 'ready'
```

#### Controller Store Dependencies
```typescript
// Required for 3D model selection
configuration.model || configuration.groups[0].model_name → determines robot model type
```

#### Sim3DStore Initialization
```typescript
// Triggered after splash screen closure
initializeModel(modelName) → {
  robotModel: RobotModelInstance,
  modelName: string,
  modelParams: Record<string, any>
}
```

## Position Updater Service Integration

### Initialization Trigger
```typescript
// Called from splash screen closure
initPositionUpdater() {
  // Sets up subscription to serverStore
  serverStore.subscribe((state) => {
    if (state.is3DSimRunning && state.hasValidRobotModel) {
      startPositionUpdater();
    } else {
      stopPositionUpdater();
    }
  });
}
```

### Update Cycle
```typescript
// Runs every 100ms when active
updatePosition() {
  if (isSimulation) {
    updateFromSimulation();  // Uses robotModel.getNextSamplePosition()
  } else if (isConnected) {
    updateFromLiveController();  // Uses motionService.groupGetPosition()
  }
}
```

## Skippable Splash Screen Behavior

### Skip Conditions
The splash screen can be closed when:

**Simulation Mode:**
- `simulationMode = true`
- `configLoaded = true`

**Connected Mode:**
- `connected = true`
- `configLoaded = true`
- `networkInitialized = true`
- `axesInitialized = true`
- `serverSystemStatus = 'ready'`

### Direct 3D Initialization
When splash screen is skipped or closed:

1. **Immediate 3D Panel Load**: The 3D simulation panel initializes regardless of splash screen state
2. **Conditional Rendering**: Rendering only starts when `showSplashScreen = false`
3. **Store Validation**: 3D panel validates required store states before initialization

```typescript
// 3D panel effect
$effect(() => {
  if (!showSplashScreen && isInitialized) {
    if (renderer) {
      renderer.startRendering();
    }
  }
});
```

## Error Handling & Recovery

### Configuration Errors
```typescript
// Controller store error states
configurationError: string | null
configurationErrorDetails: {
  type: 'validation' | 'network' | 'parse' | 'unknown',
  field?: string,
  expected?: string,
  message: string
}
```

### 3D Initialization Errors
```typescript
// 3D panel error handling
try {
  robotModel = await sim3dStore.initializeModel(modelName);
} catch (modelError) {
  // Fallback to default model
  robotModel = await sim3dStore.initializeModel('ARC1000');
}
```

### Connection Errors
```typescript
// Server store error states
connectionError: string | null
serverSystemError: string | null
```

## Performance Considerations

### Lazy Initialization
- 3D renderer only created when panel is visible
- Robot models loaded on-demand
- Position updates only active when `is3DSimRunning = true`

### Resource Management
```typescript
// Cleanup on component destroy
onDestroy(() => {
  if (renderer) {
    renderer.dispose();
  }
  if (robotModel) {
    robotLoader.disposeModel(modelName);
  }
  serverStore.set3DSimRunning(false);
});
```

### Update Optimization
- Position updates: 100ms interval
- Visual updates: Only when position changes
- Rendering: 60fps via requestAnimationFrame

## Key Integration Points

### Store → Service Communication
```typescript
// Services read store state for validation
const config = get(controller);
if (!config.configuration) {
  throw new Error('Configuration not available');
}
```

### Service → Store Updates
```typescript
// Services update stores directly
serverStore.setNetworkInitialized(true);
controller.loadFromServer();
sim3dStore.initializeModel(modelName);
```

### Reactive UI Updates
```typescript
// UI components react to store changes
let isRunning = $derived($serverStore.is3DSimRunning);
let connected = $derived($serverStore.isConnected);
```

This architecture ensures a smooth user experience with proper error handling, resource management, and clear separation of concerns between simulation and connected modes. 