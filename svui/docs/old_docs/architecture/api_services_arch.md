# API & Services Architecture Documentation

## Overview

This document describes the API and services layer architecture of the robot controller frontend application. The system follows a layered architecture pattern with clear separation of concerns between the API layer, services layer, and state management (stores).

## Architecture Layers

```
┌─────────────────────────────────────────────────────────────┐
│                    UI Components                            │
├─────────────────────────────────────────────────────────────┤
│                    Stores (State)                           │
├─────────────────────────────────────────────────────────────┤
│                    Services Layer                           │
├─────────────────────────────────────────────────────────────┤
│                    API Layer                                │
├─────────────────────────────────────────────────────────────┤
│                Robot Controller Backend                     │
└─────────────────────────────────────────────────────────────┘
```

## API Layer

### Core Components

#### BaseApi (`src/lib/api/base.ts`)
The foundation class providing common HTTP functionality:

**Key Features:**
- Axios-based HTTP client with interceptors
- Comprehensive error handling and retry logic
- Simulation mode support for development/testing
- Request/response logging
- Timeout and configuration management

**Core Methods:**
- `request<T>()` - Generic HTTP request handler
- `get<T>()` - GET request wrapper
- `post<T>()` - POST request wrapper  
- `reqAndWait<T>()` - Command execution with polling for completion

#### ServerApi (`src/lib/api/server.ts`)
Concrete implementation providing direct mappings to robot controller endpoints:

**Endpoint Categories:**
- **System Operations**: Software version, configuration, network initialization
- **Axis Control**: Individual axis servo control, positioning, velocity control
- **Group Operations**: Multi-axis coordinated movements, end effector control
- **Conveyor Integration**: Conveyor speed control, tracking, intercept operations
- **Container Management**: Container state management, pickup/dropoff operations
- **CANopen/EtherCAT**: Low-level fieldbus communication (COE operations)

**Example API Methods:**
```typescript
// System operations
async getSoftwareVersion(): Promise<ApiResponse<SwVersionResponse>>
async initNetwork(): Promise<ApiResponse<CmdRspRslt>>
async initAxes(): Promise<ApiResponse<CmdRspRslt>>

// Motion control
async axisMovePos(axisIdx: number, endPos: number): Promise<ApiResponse<AxisMovePosData>>
async groupMovePos(groupIdx: number, endPos: number[], coordType: string): Promise<ApiResponse<GroupMovePosData>>

// Conveyor operations
async groupConvIntercept(groupIdx: number, convIdx: number, prtIdx: number, label: string, dropRz: number): Promise<ApiResponse<GroupConvInterceptData>>
```

### Type System (`src/lib/api/types/`)

**Modular Type Organization:**
- `common.ts` - Base response interfaces, API configuration
- `axis.ts` - Single axis operation types
- `group.ts` - Multi-axis group operation types
- `conveyor.ts` - Conveyor system types
- `container.ts` - Container management types
- `coe.ts` - CANopen/EtherCAT communication types

**Core Interfaces:**
```typescript
interface BaseResponse {
  rslt: number;  // Result/error code
  done: boolean; // Completion status
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
}
```

## Services Layer

### Base Service (`src/lib/services/base.service.ts`)

Provides common functionality for all services:

**Key Features:**
- Standardized response handling with `ServiceResponse<T>` interface
- Automatic retry logic with configurable attempts and delays
- Success validation based on response structure
- Index validation utilities

**Core Methods:**
```typescript
protected async handleResponse<T>(response: Promise<T>): Promise<ServiceResponse<T>>
protected async retry<T>(operation: () => Promise<T>, maxAttempts = 3, delayMs = 1000): Promise<T>
protected isSuccessful(response: unknown): boolean
```

### Service Implementations

#### SystemService (`src/lib/services/system.service.ts`)
**Responsibilities:**
- System-level operations and configuration management
- Network and axes initialization
- Software version retrieval
- Server connection management

**Key Methods:**
- `getSoftwareVersion()` - Retrieve controller software version
- `getConfiguration()` / `saveConfiguration()` - Configuration management
- `initNetwork()` / `initAxes()` - System initialization
- `requestPreOperational()` / `requestOperational()` - State transitions

#### MotionService (`src/lib/services/motion.service.ts`)
**Responsibilities:**
- Robot motion control (individual axes and coordinated groups)
- Position monitoring and control
- Servo control and safety operations

**Key Methods:**
- `axisServo()` - Enable/disable individual axis servos
- `axisMoveToPosition()` / `axisMoveRelative()` - Single axis positioning
- `groupMoveToPosition()` / `groupMoveRelative()` - Coordinated group movements
- `axisGetPosition()` / `groupGetPosition()` - Position feedback

#### ConveyorService (`src/lib/services/conveyor.service.ts`)
**Responsibilities:**
- Conveyor system integration
- Target tracking and interception
- Coordinated robot-conveyor operations

**Key Methods:**
- `setSpeed()` - Conveyor speed control
- `interceptTarget()` - Target interception operations

#### JogService (`src/lib/services/jog.service.ts`)
**Responsibilities:**
- Manual robot jogging operations
- Real-time position control
- Step size management for precise movements

### Service Patterns

**Singleton Pattern:**
All services implement the singleton pattern for consistent state management:

```typescript
export class MotionService extends BaseService {
    private static instance: MotionService;
    
    public static getInstance(): MotionService {
        if (!MotionService.instance) {
            MotionService.instance = new MotionService();
        }
        return MotionService.instance;
    }
}
```

**Configuration Validation:**
Services validate controller configuration before operations:

```typescript
private validateConfiguration() {
    const store = get(controller);
    if (!store.configuration) {
        throw new Error('Controller configuration is not available');
    }
    return store.configuration;
}
```

## Store Integration

### Core Stores

#### ServerStore (`src/lib/stores/server.ts`)
**State Management:**
- Connection status and server information
- Simulation mode control
- Network and axes initialization status
- 3D simulation state

**Store Interactions:**
- Services call `serverStore.checkConnection()` for connectivity validation
- API layer checks `isSimulation` store for simulation mode routing
- System services update initialization status through store methods

#### ControllerStore (`src/lib/stores/controller.ts`)
**State Management:**
- Robot configuration data
- Configuration validation and error handling
- Version tracking

**Store Interactions:**
- Services validate configuration before operations using `get(controller)`
- Configuration loading/saving through dedicated store methods
- Error state management with detailed error categorization

#### RobotState (`src/lib/stores/robotState.ts`)
**State Management:**
- Current robot position and status
- Motion state tracking
- Real-time position updates

### Store-Service Interaction Patterns

**1. Service → Store Updates:**
```typescript
// Services update stores directly
await serverStore.checkConnection();
controller.loadFromServer();
```

**2. Store → Service Validation:**
```typescript
// Services read store state for validation
const config = get(controller);
if (!config.configuration) {
    throw new Error('Configuration not available');
}
```

**3. Reactive Store Dependencies:**
```typescript
// Stores can derive from other stores
export const isConnected = derived(serverStore, $server => $server.isConnected);
```

## Data Flow Patterns

### Request Flow
1. **UI Component** triggers action
2. **Service** validates configuration from stores
3. **Service** calls API layer method
4. **API Layer** handles HTTP communication or simulation
5. **Service** processes response and updates stores
6. **UI Components** react to store changes

### Error Handling Flow
1. **API Layer** catches HTTP errors and wraps in `ApiResponse`
2. **Service Layer** processes API errors and wraps in `ServiceResponse`
3. **Stores** maintain error state for UI display
4. **UI Components** display errors from store state

### Simulation Mode Flow
1. **ServerStore** manages simulation mode state
2. **API Layer** checks simulation mode and returns mock responses
3. **Services** operate normally, unaware of simulation
4. **Stores** maintain consistent state regardless of mode

## Key Features

### Simulation Support
- Complete simulation mode for development and testing
- Mock responses maintain same interface as real API
- Seamless switching between simulation and real hardware

### Error Resilience
- Comprehensive error handling at all layers
- Automatic retry logic with exponential backoff
- Detailed error categorization and reporting

### Type Safety
- Full TypeScript coverage with strict typing
- Modular type organization for maintainability
- Runtime validation where necessary

### Logging Integration
- Structured logging throughout all layers
- Request/response logging for debugging
- Error tracking with context information

## Configuration Management

### API Configuration
```typescript
interface ApiConfig {
  baseUrl: string;
  timeout: number;
  simulationMode: boolean;
}
```

### Service Configuration
- Services access configuration through controller store
- Configuration validation before operations
- Dynamic configuration updates supported

## Future Considerations

### Scalability
- Service layer designed for easy extension
- Modular API type system supports new endpoints
- Store architecture supports additional state management needs

### Testing
- Simulation mode enables comprehensive testing
- Service layer abstraction facilitates unit testing
- Type system ensures interface compliance

### Monitoring
- Comprehensive logging for operational monitoring
- Error tracking and reporting capabilities
- Performance monitoring through request timing 