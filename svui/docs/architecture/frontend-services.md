# Frontend Services Architecture

## Overview

The robot controller frontend is built on SvelteKit and implements a service-oriented architecture with several key services that handle different aspects of robot control, monitoring, and user interaction. This document outlines the architecture and implementation details of these services.

## Core Services

### 1. Motion Service (`motion.service.ts`)

**Purpose**: Handles all robot motion control operations including axis and group movements.

**Key Features**:
- Singleton pattern implementation
- Extends `BaseService` for retry logic and error handling
- Provides both axis-level and group-level control methods
- Communicates with backend robot controller via server proxy

**Main Methods**:
- **Axis Control**: `axisServo()`, `axisMoveToPosition()`, `axisMoveWithVelocity()`, `axisMoveRelative()`
- **Group Control**: `groupServo()`, `groupMoveToPosition()`, `groupMoveRelative()`, `groupGetPosition()`
- **Status Operations**: `axisGetAlarms()`, `groupGetAlarms()`, `axisWaitForMotion()`

**Implementation Details**:
- Uses retry mechanism for reliability
- All operations return `ServiceResponse<T>` with success/error states
- Integrates with server proxy for backend communication
- Supports both individual axis control and coordinated group movements

### 2. Jog Service (`jog.service.ts`)

**Purpose**: Provides manual jogging capabilities for robot positioning with step-based movements.

**Key Features**:
- Queue-based movement processing to prevent concurrent operations
- Configurable step sizes (small: 1mm, medium: 5mm, large: 10mm, xlarge: 25mm)
- Real-time position tracking and updates
- Integration with RoboViz for coordinate system handling

**Architecture**:
```typescript
interface JogState {
  position: JogPosition;
  isMoving: boolean;
  lastError: string | null;
}
```

**Movement Queue System**:
- Movements are queued to ensure sequential execution
- Prevents robot conflicts by processing one movement at a time
- Automatically refreshes position after each movement
- Handles coordinate system transformations via robot models

**Implementation Details**:
- Uses Svelte stores for reactive state management
- Integrates with `motionService` for actual robot movements
- Supports world coordinate system movements (X, Y, Z, RZ)
- Automatic position refresh after movements complete

### 3. System Service (`system.service.ts`)

**Purpose**: Manages system-level operations including configuration, network initialization, and software information.

**Key Responsibilities**:
- **Configuration Management**: Get/set robot controller configuration
- **Network Operations**: Initialize EtherCAT network and axes
- **Software Information**: Retrieve version and environment details
- **Slave Management**: Handle EtherCAT slave operations

**Main Operations**:
- `getConfiguration()` / `saveConfiguration()`: Controller config management
- `initNetwork()` / `initAxes()`: System initialization
- `requestPreOperational()` / `requestOperational()`: EtherCAT state management
- `getSoftwareVersion()`: Backend software version retrieval

### 4. Console/Messaging Service (`console.svelte.ts`)

**Purpose**: Centralized message logging and user feedback
**Type**: Reactive store with service-like functionality

**Key Responsibilities**:
- Message collection and categorization
- Integration with application logger
- User notification management
- Message history and limits

**Key Methods**:
- `addMessage(message, type, source)` - Add new message
- `clearMessages()` - Clear message history
- `getMessages()` - Retrieve message list

**Message Types**: `info`, `warning`, `error`, `success`
**Message Sources**: `user`, `system`, `robot`

### 5. Robot Loader Service (`robot_loader.ts`)

**Purpose**: Robot model management and loading
**Type**: Singleton service

**Key Responsibilities**:
- Robot model instantiation and caching
- Model type validation and support checking
- Resource management and cleanup
- Unified robot model interface provision

**Key Methods**:
- `loadModel(modelName)` - Load/retrieve robot model instance
- `disposeModel(modelName)` - Clean up model resources
- `isModelSupported(modelName)` - Check model support
- `getSupportedModels()` - List available models

**Supported Models**: `Adeeb-D1000Z` (extensible architecture)
**Caching**: Models cached after first load for performance

### 6. RoboViz Visualization System

**Purpose**: 3D robot visualization and position tracking
**Type**: Store + Service + Renderer architecture

#### RoboViz Store (`roboViz/index.svelte.ts`)
**Unified API** combining model and position management:

```typescript
// Model management
currentModel: () => RobotModel | null
modelName: () => string | null
loadModel(modelName: string): Promise<RobotModel>
disposeModel(): void

// Position tracking
currentPosition: () => RobotPosition | null
partOrientations: () => RobotPartOrientations | null
updatePosition(position: RobotPosition): void
startPositionTracking(): void
stopPositionTracking(): void
```

#### Model Store (`roboViz/model.svelte.ts`)
**Responsibilities**:
- Robot model loading via `robotLoader` service
- 3D asset loading and management
- Model lifecycle management
- Resource cleanup and disposal

**Key Features**:
- Singleton pattern for model instances
- Automatic asset loading for 3D models
- Safe disposal with resource cleanup
- Integration with robot loader service

#### Position Store (`roboViz/position.svelte.ts`)
**Responsibilities**:
- Real-time position tracking (2-second intervals)
- Dual-mode operation (simulation/connected)
- Position coordinate extraction from robot models
- Part orientation calculation for 3D rendering

**Scheduled Operations**:
```typescript
// Position tracking interval
const UPDATE_INTERVAL = 2000; // 2 seconds
setInterval(async () => {
  if (isSimulationMode()) {
    // Use model sample positions
    position = currentModel.getSamplePosition();
  } else {
    // Query real robot position
    position = await motionService.groupGetPosition();
  }
  updatePartOrientations(position);
}, UPDATE_INTERVAL);
```

#### 3D Renderer (`painters/viz3d_renderer.ts`)
**Purpose**: Three.js-based 3D visualization engine

**Key Responsibilities**:
- Three.js scene setup and management
- Robot model 3D rendering
- Real-time position updates
- Camera controls and interaction
- Performance-optimized rendering loop

**Key Features**:
- **Event-driven rendering** - Only renders when changes occur
- **Part mesh mapping** - Efficient part-to-mesh lookups
- **Coordinate system transformation** - Robot model to Three.js conversion
- **Dual camera system** - Main scene + axes helper overlay
- **Resource management** - Proper cleanup and disposal

**Rendering Pipeline**:
```typescript
// Setup robot visuals (one-time)
setupRobotVisuals(model: RobotModel): void

// Update robot positions (real-time)
updateRobotVisuals(partOrientations: RobotPartOrientations): void

// Event-driven render loop
startRendering(): void // Only renders when needsUpdate = true
```

**Performance Optimizations**:
- Low-power WebGL settings
- Conditional rendering based on change flags
- ResizeObserver for efficient container resizing
- Mesh caching and reuse

## Scheduled/Background Operations

The frontend runs several scheduled operations for real-time monitoring and updates:

### 1. Connection Monitoring (`connection.svelte.ts`)

**Schedule**: Every 10 seconds
**Purpose**: Server connectivity and health monitoring

```typescript
// Connection check interval
const CHECK_INTERVAL = 10000;
setInterval(async () => {
  const isConnected = await checkServerConnection();
  updateConnectionState(isConnected);
}, CHECK_INTERVAL);
```

**Features**:
- Heartbeat tracking with timestamps
- Error state management
- Master timeout integration (35-second limit)
- Simulation mode awareness

### 2. Position Tracking (`position.svelte.ts`)

**Schedule**: Every 2 seconds
**Purpose**: Continuous robot position monitoring for visualization

```typescript
// Position update interval
const UPDATE_INTERVAL = 2000;
setInterval(async () => {
  if (isSimulationMode()) {
    // Use model sample positions
    position = currentModel.getSamplePosition();
  } else {
    // Query real robot position
    position = await motionService.groupGetPosition();
  }
  // Update 3D visualization
  updatePartOrientations(position);
}, UPDATE_INTERVAL);
```

**Dual Mode Operation**:
- **Simulation Mode**: Uses model sample positions
- **Connected Mode**: Queries real robot position via `motionService.groupGetPosition()`
- **3D Integration**: Automatically updates visualization renderer

### 3. Service Provider Polling (`services.ts`)

**Schedule**: Every 100ms
**Purpose**: Monitor simulation mode and robot model changes

```typescript
// Fast polling for mode/model changes
setInterval(() => {
  set(isSimulationMode());
}, 100);
```

**Dynamic Service Switching**:
- Switches between real `motionService` and `simulationService`
- Responds to robot model changes
- Enables seamless simulation/real mode transitions

### 4. Jog Position Updates (`jog.svelte` component)

**Schedule**: Every 1 second (in jog component)
**Purpose**: Refresh position display during jogging operations

```typescript
// Position refresh in jog component
positionUpdateInterval = setInterval(async () => {
  await jogService.refreshPosition();
  // Triggers position store update → 3D visualization update
}, 1000);
```

## Service Communication Architecture

The frontend follows a layered communication pattern:

```
UI Components → Stores → Services → Server Proxy → Robot Backend
                ↓
         3D Visualization
```

### Request Flow
1. **UI Component** triggers action
2. **Store** coordinates state and calls service
3. **Service** formats request and handles business logic
4. **Server Proxy** manages HTTP communication and polling
5. **Robot Backend** processes command and returns result

### Response Flow
1. **Robot Backend** sends response
2. **Server Proxy** handles polling and timeout
3. **Service** processes response and updates state
4. **Store** emits reactive updates
5. **UI Components** automatically re-render
6. **3D Visualization** updates based on position changes

### Visualization Data Flow
```
Motion Service → Position Store → RoboViz Store → 3D Renderer
       ↓              ↓              ↓           ↓
   Real/Sim      Position       Part         Scene
   Position      Tracking    Orientations   Update
```

**Real-time Updates**:
- Position tracking (2s) → Part orientation calculation → 3D mesh updates
- Simulation mode switching → Service provider change → Visualization update
- Model loading → 3D asset loading → Scene setup → Rendering start

### Error Handling
- **Service Level**: Retry logic and error formatting
- **Store Level**: Error state management
- **UI Level**: User-friendly error display
- **Global Level**: Master timeout and server disable
- **Visualization Level**: Graceful fallback and resource cleanup

### Timeout and Retry Logic

**Master Timeout System** (35 seconds):
- Prevents infinite retry loops
- Disables UI when server becomes unresponsive
- Provides clear error feedback to users

**Individual Request Timeouts** (5 seconds):
- Quick feedback for individual operations
- Allows for retry attempts within master timeout window

## Integration Points

### 1. Robot Model Integration
- Services adapt to different robot models (Delta, etc.)
- Coordinate system transformations handled by model classes
- Position validation and interpretation model-specific

### 2. Simulation Mode
- Services automatically switch between real and simulated backends
- Simulation service provides realistic robot behavior
- Seamless mode transitions without service restart

### 3. State Management
- Reactive stores provide real-time UI updates
- Services maintain internal state while exposing reactive interfaces
- Consistent state synchronization across components

## Error Handling Strategy

### Service Level
- All services extend `BaseService` with retry logic
- Consistent `ServiceResponse<T>` return pattern
- Automatic error logging and user notification

### System Level
- Global busy state prevents concurrent operations
- Master timeout prevents system lockup
- Graceful degradation in simulation mode

### User Feedback
- Console service provides centralized message display
- Error messages include context and suggested actions
- Real-time status updates via reactive stores

## Performance Considerations

### Scheduled Operations
- Connection checks: 10s interval (low frequency, non-critical)
- Position tracking: 2s interval (balance between responsiveness and load)
- Service polling: 100ms interval (fast response to mode changes)

### Memory Management
- Console messages limited to 1000 entries
- Automatic cleanup of completed operations
- Singleton pattern prevents service duplication

### Network Optimization
- Request queuing prevents server overload
- Busy state management ensures sequential operations
- Timeout mechanisms prevent hanging requests

## Architecture Issues and v0.0.2 Refactoring Plan

### Current Architecture Problems

The current frontend implementation has **mixed patterns** that create architectural inconsistencies:

**Problem 1: Direct Service Usage in Components**
```typescript
// ❌ CURRENT: Components directly call services
import { systemService as system } from '$lib/services/system.service';

// Component handles business logic and state
async function initializeNetwork() {
    isInitializingNetwork = true;  // Local state duplication
    try {
        const response = await system.initNetwork();  // Direct service call
        networkInitialized = response.success;
    } finally {
        isInitializingNetwork = false;
    }
}
```

**Problem 2: State Duplication**
- Components maintain local state (`isInitializingNetwork`, `networkInitialized`) 
- Same state exists in stores but isn't used consistently
- Creates synchronization issues and testing complexity

**Problem 3: Business Logic in UI Components**
- Error handling scattered across components
- Service coordination logic in presentation layer
- Difficult to test and maintain

### Recommended Store-Centric Architecture

**Pattern**: `UI Components ← Stores ← Services ← Backend`

#### ✅ RECOMMENDED: Store-Centric Pattern

```typescript
// Store coordinates services and exposes reactive state
export const systemStore = {
  // Reactive state
  isInitializing: () => _isInitializing,
  networkStatus: () => _networkStatus,
  initializationError: () => _error,
  
  // Actions that coordinate service calls
  async initializeNetwork() {
    _isInitializing = true;
    _error = null;
    
    try {
      const result = await systemService.initNetwork();
      _networkStatus = result.success ? 'ready' : 'error';
      if (!result.success) _error = result.error;
      return result;
    } finally {
      _isInitializing = false;
    }
  }
}
```

```svelte
<!-- ✅ GOOD: Component uses store for both state and actions -->
<script>
  import { systemStore } from '$lib/stores/system';
  
  // Simple reactive state access
  const { isInitializing, networkStatus, initializeNetwork } = systemStore;
  
  // Clean derived state
  const canInitialize = $derived(networkStatus() !== 'ready' && !isInitializing());
</script>

<Button disabled={!canInitialize} onclick={initializeNetwork}>
  {isInitializing() ? 'Initializing...' : 'Initialize Network'}
</Button>
```

### Benefits of Store-Centric Approach

1. **Single Source of Truth**: All state lives in stores
2. **Reactive UI**: Components automatically update when store state changes
3. **Testability**: Easy to mock stores for testing
4. **Consistency**: All components follow the same pattern
5. **State Persistence**: Store state can persist across component unmounts
6. **Separation of Concerns**: Clear boundaries between presentation and business logic

### v0.0.2 Refactoring Strategy

#### Phase 1: Store Enhancement
- **Enhance existing stores** to wrap service calls with reactive state
- **Create missing stores** for services that don't have corresponding stores
- **Standardize store interfaces** with consistent patterns

#### Phase 2: Component Refactoring
- **Replace direct service calls** with store method calls
- **Remove local state duplication** (e.g., `isInitializingNetwork`)
- **Simplify component logic** to focus on presentation

#### Phase 3: Service Cleanup
- **Keep services pure** - no UI state management
- **Remove UI-specific logic** from services
- **Standardize service interfaces** for store consumption

### Implementation Guidelines

#### When to Use Direct Service Calls (Exceptions)
Direct service calls are acceptable for:
- **One-off operations** with no persistent state
- **Utility functions** that don't affect global state
- **Fire-and-forget** operations

#### Store Design Patterns
```typescript
// Standard store pattern
export const featureStore = {
  // Reactive state getters
  state: () => _state,
  isLoading: () => _isLoading,
  error: () => _error,
  
  // Actions that coordinate services
  async performAction(params) {
    _isLoading = true;
    _error = null;
    
    try {
      const result = await service.performAction(params);
      _state = result.data;
      return result;
    } catch (error) {
      _error = error.message;
      throw error;
    } finally {
      _isLoading = false;
    }
  },
  
  // State management
  reset() {
    _state = initialState;
    _error = null;
  }
};
```

### Priority Components for v0.0.2 Refactoring

1. **`splash_screen.svelte`** - High complexity, mixed patterns
2. **Jog components** - Direct service usage
3. **Settings components** - Configuration management
4. **Status components** - Multiple service interactions

### Success Metrics

- **Consistency**: All components follow store-centric pattern
- **Testability**: Components can be tested without service mocks
- **Maintainability**: Business logic centralized in stores
- **Performance**: Reduced re-renders through proper reactive state

## Future Considerations

### Scalability
- Service architecture supports additional robot types
- Modular design allows for new service integration
- Plugin architecture potential for custom operations
- Store-centric pattern scales well with complex state management

### Monitoring
- Comprehensive logging at all service levels
- Performance metrics collection potential
- Health check endpoints for system monitoring
- Store state debugging and inspection tools

### Security
- Service layer provides abstraction for security implementation
- Centralized authentication potential
- Audit logging capabilities through console service
- Store-level access control and validation
