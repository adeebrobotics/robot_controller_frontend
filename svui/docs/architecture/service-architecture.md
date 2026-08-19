# Service Architecture

The application implements a service layer that encapsulates business logic, orchestrates API calls, and manages error handling. Services provide a clean separation between UI components and the HTTP API layer, enabling testability and maintainability.

## Service Layer Purpose

The service layer serves as the business logic tier in the four-layer architecture (Components → Stores → Services → API). Services exist to:

**Encapsulate Business Logic** — Complex operations like jog movements, conveyor tracking, and configuration management require multi-step coordination. Services contain this logic, keeping components and stores focused on their responsibilities.

**Orchestrate API Calls** — Single UI actions often require multiple API calls. Services coordinate these calls, handle sequencing, and manage dependencies between operations.

**Provide Error Handling** — Services implement consistent error handling, retry logic, and validation. This prevents error handling code from scattering across components.

**Enable Testing** — Services can be tested independently of the UI. Mock services allow component testing without backend dependencies.

## Service Implementation Patterns

All services follow consistent architectural patterns for maintainability and predictability.

**Singleton Pattern:**
Services are implemented as singletons to ensure consistent state and avoid redundant initialization. The singleton pattern provides:
- Single source of truth for service state
- Shared resources (HTTP clients, configuration)
- Predictable lifecycle management

**Factory Pattern:**
Services use factory functions with private constructors:
```
const createService = () => { /* service implementation */ }
export const service = createService()
```
This pattern enables:
- Lazy initialization
- Dependency injection for testing
- Clean module boundaries

**Response Wrapping:**
All service methods return a standardized `ServiceResponse<T>` type:
```
interface ServiceResponse<T> {
  success: boolean
  data?: T
  error?: string
}
```
This provides:
- Consistent error handling across all services
- Type-safe response handling
- Clear success/failure indication

**Retry Logic:**
Services implement automatic retry for transient failures:
- Configurable retry attempts (default: 1 attempt)
- Exponential backoff between retries
- Different retry strategies for different error types
- Retry only for idempotent operations

See [Store APIs](../reference/store-apis.md) for service method signatures and [Error Codes](../reference/error-codes.md) for error handling reference.

## Service Inventory

The application implements eight primary services, each responsible for a specific domain.

### MotionService

**Responsibilities:** Robot motion control for individual axes and coordinated groups.

**Key Operations:**
- Servo control (enable/disable)
- Position movements (absolute, relative, velocity-based)
- Motion completion monitoring
- Alarm management
- Emergency stop coordination

**Integration Points:**
- Calls [Server API](../reference/server-api.md) for all motion commands
- Updates [controller status store](../reference/store-apis.md#controllerstatus) with position data
- Coordinates with JogService for manual movements

### JogService

**Responsibilities:** Manual robot jogging operations with safety guarantees.

**Key Operations:**
- Movement queue management (sequential execution)
- Step size calculation based on axis configuration
- Position polling and refresh
- Error recovery and state management

**Integration Points:**
- Calls MotionService for actual movements
- Implements [state machine](state-machines.md#jog-panel-state-machine) for state transitions
- Updates jog panel store with position data

**Design Rationale:**
JogService exists separately from MotionService because jogging requires specialized logic:
- Sequential queue prevents concurrent movements
- Step sizes vary by axis type (rotary vs linear)
- Position polling happens during idle periods
- Error recovery requires state machine management

### ConveyorService

**Responsibilities:** Conveyor system integration and tracking operations.

**Key Operations:**
- Conveyor speed control
- Camera calibration
- Target interception
- Tracking operations (descend, track, ascend)

**Integration Points:**
- Calls Server API for conveyor commands
- Coordinates with CameraService for calibration
- Integrates with CycleService for automated operations

### ContainerService

**Responsibilities:** Container management and pickup/dropoff operations.

**Key Operations:**
- Container calibration
- Pickup and dropoff coordination
- Container state management (empty/full)
- Grid-based positioning

**Integration Points:**
- Calls Server API for container commands
- Coordinates with ConveyorService for tracking
- Integrates with CycleService for automation

### SystemService

**Responsibilities:** System-level operations and configuration management.

**Key Operations:**
- Configuration loading and saving
- Network initialization
- Axes initialization
- Software version retrieval
- EtherCAT state management

**Integration Points:**
- Calls Server API for system commands
- Updates [controller store](../reference/store-apis.md#controllerstore) with configuration
- Coordinates with ConnectionStore for network status

### PyodideWorkerService

**Responsibilities:** Python script execution in a Web Worker environment.

**Key Operations:**
- Worker lifecycle management
- Script execution with context injection
- Output streaming (stdout/stderr)
- Execution cancellation

**Integration Points:**
- Manages Pyodide WASM runtime
- Streams output to SysTray console
- Implements [state machine](state-machines.md#script-execution-state-machine) for execution states

**Design Rationale:**
Scripts run in a Web Worker to:
- Prevent blocking the main UI thread
- Isolate script execution from application state
- Provide clean cancellation mechanism
- Enable timeout enforcement

### RobotLoader

**Responsibilities:** Robot model factory and asset management.

**Key Operations:**
- Model instantiation based on configuration
- GLTF asset loading
- Model caching and reuse
- Resource disposal

**Integration Points:**
- Creates model instances for [RoboViz store](../reference/store-apis.md#roboviz)
- Loads 3D assets for [visualization pipeline](3d-visualization-pipeline.md)
- Validates model configuration

### CameraService

**Responsibilities:** Camera configuration and calibration operations.

**Key Operations:**
- Camera parameter management
- Calibration coordination
- Image capture (future enhancement)

**Integration Points:**
- Coordinates with ConveyorService and ContainerService
- Integrates with SystemService for configuration

## Store-Service Integration Patterns

Services and stores interact through well-defined patterns that maintain separation of concerns.

**Pattern 1: Service Updates Store**
Services call store methods to update state after operations complete:
```
service.performOperation()
  └─> await apiCall()
  └─> store.updateState(result)
```
This pattern is used for:
- Position updates after movements
- Configuration changes after save operations
- Status updates after initialization

**Pattern 2: Store Reads Service**
Stores expose getters that return service state:
```
store.getState()
  └─> service.getCurrentState()
```
This pattern is used for:
- Jog panel position display
- Connection status display
- Configuration validation

**Pattern 3: Component Orchestrates**
Components call service methods and read from stores:
```
component.handleUserAction()
  └─> service.performOperation()
  └─> store.getState() // reactive update
```
This pattern ensures:
- Components remain presentation-focused
- Services handle business logic
- Stores manage reactive state

**Pattern 4: Service Validates Store**
Services read store state to validate operations:
```
service.performOperation()
  └─> config = store.getConfiguration()
  └─> validate(config)
  └─> proceed with operation
```
This pattern prevents:
- Operations on invalid configuration
- Movements outside configured limits
- Commands to uninitialized systems

## Error Handling Strategy

Services implement a three-tier error handling strategy that provides clear feedback and enables recovery.

**Tier 1: Service-Level Handling**
Services catch and process API errors:
- Translate API errors to user-friendly messages
- Implement retry logic for transient failures
- Validate responses for correctness
- Log errors with context information

**Tier 2: Store-Level Handling**
Stores maintain error state for UI display:
- Store error messages in reactive state
- Provide error clearing methods
- Track error history (optional)
- Expose error getters to components

**Tier 3: Component-Level Handling**
Components display errors to users:
- Show error messages in UI
- Provide retry buttons
- Disable actions during errors
- Clear errors on user action

**Error Types:**
- **Network Errors** — Connection failures, timeouts
- **Validation Errors** — Invalid inputs, out-of-bounds values
- **Hardware Errors** — Servo failures, alarm conditions
- **Configuration Errors** — Missing or invalid configuration
- **State Errors** — Invalid state transitions

See [Error Codes](../reference/error-codes.md) for the complete error reference.

## Known Architecture Issues

The current service architecture has several known issues that require refactoring. These issues are documented for transparency and to guide future improvements.

**Issue 1: Service-Heavy Components**
Some components contain business logic that should be in services:
- Jog panel performs position calculations
- Settings panel validates configuration inline
- Scripting panel manages worker lifecycle

**Impact:** Reduced testability, duplicated logic, harder maintenance.

**Recommended Fix:** Extract business logic into services, keep components presentation-focused.

**Issue 2: Direct Service Calls from Components**
Some components call services directly instead of going through stores:
- Bypasses store state management
- Creates inconsistent state
- Makes testing difficult

**Impact:** State inconsistencies, hard-to-debug issues.

**Recommended Fix:** Route all service calls through stores, maintain single source of truth.

**Issue 3: Inconsistent Error Handling**
Services handle errors differently:
- Some services retry, others don't
- Error messages vary in format
- Some errors are logged, others are silent

**Impact:** Inconsistent user experience, hard to debug failures.

**Recommended Fix:** Standardize error handling in BaseService, enforce consistent patterns.

**Issue 4: Missing Service Abstractions**
Some operations lack dedicated services:
- Configuration validation is inline
- Network initialization is scattered
- Error recovery is ad-hoc

**Impact:** Duplicated code, inconsistent behavior.

**Recommended Fix:** Create dedicated services for validation, initialization, and recovery.

## Refactoring Roadmap

The service layer requires incremental refactoring to address the issues above. The recommended approach:

**Phase 1: Standardize Error Handling**
- Implement consistent error handling in BaseService
- Standardize error message format
- Add comprehensive logging
- Create error recovery utilities

**Phase 2: Extract Business Logic**
- Move position calculations from JogPanel to JogService
- Move configuration validation to ValidationService
- Move network initialization to NetworkService
- Keep components presentation-focused

**Phase 3: Route Through Stores**
- Update components to call stores instead of services
- Add store methods for all service operations
- Maintain single source of truth
- Improve testability

**Phase 4: Add Missing Services**
- Create ValidationService for configuration checks
- Create NetworkService for initialization
- Create RecoveryService for error recovery
- Reduce code duplication

**Success Metrics:**
- All business logic in services (0% in components)
- All service calls routed through stores
- Consistent error handling across all services
- 80%+ test coverage for service layer

## Related Architecture

- [System Architecture](architecture.md) — Overall layer separation and data flow
- [State Management](state-management.md) — Store architecture and reactivity
- [API Routing](api-routing-architecture.md) — Proxy layer and request coordination
- [State Machines](state-machines.md) — Service state management
- [Error Codes](../reference/error-codes.md) — Error handling reference
- [Store APIs](../reference/store-apis.md) — Service method signatures
