# Refactoring Plan: Simulation, Server, and Service Architecture

## 1. Introduction

This document outlines an architectural refactoring plan for the robot controller frontend. The primary goals are to:
- Enhance modularity and separation of concerns.
- Improve testability by decoupling components from direct hardware/simulation dependencies.
- Establish clear data ownership and flow.
- Create a flexible foundation for future expansion of simulation capabilities and application features.

This plan addresses the need for a robust way to handle different operational modes (simulation vs. live server connection) and manage shared application state.

## 2. Original User Prompt (Context from Previous Discussion)

The following points were raised by the user, guiding this architectural plan:

> 1. The simulaiton mode is tracked by stores/server.ts Use that instead, just check the update source depending on whether it is simulation or not. If it is not simulation and isconnected is false, do not update. (or maybe we should stop the timer)
> 2. Robot position (and other state vars possibly) is needed by multiple components. So maybe we should rename `sim3d.ts` into ~robotPosition.
> 3. We should figure where to hold the robotModel, and if we should hold it in multiple stores or not. What are the correct Soft-engineering patters for this?
> 4. We should probably create a seperate store/service for simulation. When in sim mode, all calls to server (ex: motion.service) simply gets handled by the simulation section.
> You are a senior architect. Create a high level plan evaluating current application architecture with your professional expertise.

And,

> 1. We want to use a main app store/service that init/manages the global state. It can also expose the correct service/store depending on sim/connected settings. Check the current implemetation and understand what can be considered part of the global app state or service. 

> 2. Use the global/system service to provide other services (motion.service vs simulationService) depending on sim/server state. Maybe the other stores can subscribe to the main app store. (Use something like option A). 

> 3. The simulation store will only have a very little functionality for now compared to motion.service (and other server API calls). We will make the interface the same later, but for now we can implement only the position related functions in the sim service. All other function calls will throw a not implemented error.


## 3. Core Architectural Principles

This refactoring will adhere to the following software engineering principles:

*   **Single Source of Truth (SSOT)**: Critical state (e.g., simulation mode, server connection status, `RobotModel` instance) will have one definitive owner.
*   **Separation of Concerns (SoC)**: Each store and service will have a well-defined, distinct responsibility.
*   **Dependency Inversion Principle (DIP)**: High-level modules (business logic) will depend on abstractions (interfaces) rather than concrete low-level implementations (specific services). This is key for switching between real and simulated services.
*   **Encapsulation**: Stores will encapsulate their state and expose controlled ways to interact with it.

## 4. Proposed Architecture Overview

The proposed architecture introduces a `SystemService` as the central hub for global state and service provisioning. Other stores will focus on specific domains (robot model, robot position), and services will provide concrete implementations for real hardware interaction or simulation.

**(Conceptual Diagram - Text Representation)**

```
+---------------------+     +---------------------+     +-----------------------+
|     UI Components   |<--->| RobotPositionStore  |<--->|    IMotionService     |
+---------------------+     |(manages position,   |     |(Interface: Real/Sim)  |
                            | tracking logic)     |     +-----------^-----------+
                              +----^-----------^----+                 |
                                   |           |                      | (provided by)
+---------------------+            |           |           +----------+----------+
| RobotModelStore     |<-----------+           +---------->|   SystemService     |
|(manages RobotModel, |                                    |(Global State,        |
| orientations)       |                                    | Service Provisioner) |
+---------------------+                                    +----------+----------+
                                                                       |
                                       +-------------------------------+--------------------------------+
                                       |                               |                                |
                             +---------v----------+      +-------------v-----------+      +-------------v-----------+
                             |   MotionService    |      |   SimulationService   |      |      ServerStore        |
                             |(Real API calls,    |      |(Simulated API calls,   |      |(Low-level connection   |
                             | implements         |      | implements            |      | status, client mgmt)  |
                             | IMotionService)    |      | IMotionService)       |      +-----------------------+ 
                             +--------------------+      +-----------------------+
```

## 5. Key Components & Responsibilities

### 5.1. `SystemService`
*   **Location**: `src/lib/services/system.service.ts` (or a similar central location)
*   **Role**:
    *   Central hub for managing critical global application state.
    *   Acts as a Service Locator/Factory to provide appropriate service instances (real vs. simulated) to other parts of the application.
*   **Global State Managed**:
    *   `isSimulationMode: Writable<boolean>`: The SSOT for whether the application is in simulation mode. Initialized based on persisted settings or defaults.
    *   `isServerConnected: Readable<boolean>`: Derived from `ServerStore`'s status. `SystemService` subscribes to `ServerStore` and exposes a reactive boolean.
    *   Potentially other global states like `activeTheme`, `currentUser`, if they become necessary and are truly global.
*   **Service Provisioning**:
    *   `getMotionService(): IMotionService`: Returns an instance of `MotionService` or `SimulationService` based on the current `isSimulationMode` state.
    *   May provide other services in the future following the same pattern.
*   **Initialization**:
    *   Responsible for initializing its global state, potentially loading settings.
    *   Ensures core services it manages are ready.
*   **Interaction**: Other stores/services will typically obtain service instances from `SystemService` rather than importing concrete services directly. UI components might subscribe to its global state.

### 5.2. `ServerStore`
*   **Location**: `src/lib/stores/server.ts` (or existing equivalent)
*   **Role**: Manages the low-level details of server communication.
    *   Handles the API client instance.
    *   Manages connection attempts, status (connecting, connected, disconnected, error).
    *   Exposes raw connection status that `SystemService` will consume and simplify into `isServerConnected`.
*   **Note**: The `isSimulationMode` flag currently in `server.ts` should be moved to be primarily owned and managed by `SystemService`. `ServerStore` might read this for specific low-level behaviors if needed, but `SystemService` is the authority.

### 5.3. `RobotModelStore`
*   **Location**: `src/lib/stores/robotModel.store.ts` (Refactored from `sim3d.ts`)
*   **Role**: Sole owner and manager of the `RobotModel` instance and related static configuration.
*   **State**:
    *   `currentModel: RobotModel | null`: The active robot model object.
    *   `modelName: string | null`: Name of the loaded model.
    *   `selectedGroupIndex: number`: Currently selected motion group for the robot.
*   **Derived State**:
    *   `partOrientations: RobotPartOrientations | null`: Calculated based on its `currentModel` and the `currentPosition` obtained from `RobotPositionStore`. This store will subscribe to `RobotPositionStore` for position updates to trigger recalculations.
*   **Methods**: `loadModel()`, `disposeModel()`, `setSelectedGroupIndex()`.

### 5.4. `RobotPositionStore`
*   **Location**: `src/lib/stores/robotPosition.store.ts` (New or refactored)
*   **Role**: Manages the robot's current kinematic position and the logic for tracking/updating it.
*   **State**:
    *   `currentPosition: any | null` (e.g., `{ jointPos: number[], worldPos: number[], rz: number }`)
    *   `isTracking: boolean`
    *   `lastError: string | null` (related to position updates)
    *   `positionUpdateFlag: number` (timestamp for reactivity)
*   **Dependencies**:
    *   Obtains an `IMotionService` instance from `SystemService`.
    *   May subscribe to `RobotModelStore` if it needs direct access to `RobotModel` for simple simulation fallback (though ideally, `SimulationService` handles this).
*   **Logic for Position Updates (within `startTracking` interval)**:
    1.  Get `isSimulationMode` and `isServerConnected` from `SystemService`.
    2.  Get the appropriate `IMotionService` from `SystemService`.
    3.  **If `isSimulationMode` is `true`**:
        *   Call `motionService.groupGetPosition()` (which will be `SimulationService.groupGetPosition()`).
    4.  **If `isSimulationMode` is `false`**:
        *   **And `isServerConnected` is `true`**: Call `motionService.groupGetPosition()` (which will be `MotionService.groupGetPosition()`).
        *   **And `isServerConnected` is `false`**: Stop the update interval/timer. Do not attempt to fetch data. Log a "disconnected" status. The timer should be restarted when `isServerConnected` becomes `true` again.
    5.  Update `currentPosition` with the fetched/simulated data.

### 5.5. `IMotionService` (Interface)
*   **Location**: `src/lib/services/motion.interface.ts` (New)
*   **Role**: Defines the common contract for all motion-related operations. This enables polymorphism between real and simulated services.
*   **Methods**: Will mirror the public API of the current `MotionService` (e.g., `groupGetPosition()`, `axisMoveToPosition()`, `groupServo()`, etc.).

### 5.6. `MotionService`
*   **Location**: `src/lib/services/motion.service.ts`
*   **Role**: Implements `IMotionService`. Handles all communication with the actual robot controller hardware via API calls.
*   **No fundamental change** to its interaction with the server API, but it will now explicitly implement the `IMotionService` interface.

### 5.7. `SimulationService`
*   **Location**: `src/lib/services/simulation.service.ts` (New)
*   **Role**: Implements `IMotionService`. Provides simulated responses for robot operations.
*   **Initial Minimal Implementation**:
    *   `async groupGetPosition(groupIndex: number): Promise<ServiceResponse<{ jointPos: number[]; worldPos: number[]; rz: number }>>`:
        *   Returns a simulated position. This might involve:
            *   A predefined trajectory.
            *   Using `RobotModel.getNextSamplePosition()` (requires access to `RobotModelStore.currentModel`).
            *   Simple incrementing values.
        *   Returns a `ServiceResponse` structure consistent with `MotionService`.
    *   **All other methods from `IMotionService`**:
        *   Will be implemented to `async` return a `Promise` that throws an error: `throw new Error('[MethodName] not implemented in SimulationService');`
        *   Alternatively, log a warning and return a successful `ServiceResponse` with no actual operation if non-critical.
*   **Future Enhancements**: Gradually implement more methods to provide a richer simulation environment (e.g., simulated motion delays, fault conditions).

## 6. Data Flow & Interactions

*   **Initialization**: `SystemService` initializes, determines mode, and prepares service instances.
*   **Service Consumption**:
    *   Stores like `RobotPositionStore` will request `IMotionService` from `SystemService` during their setup or when an operation is needed.
    *   `const motion = systemService.getMotionService(); motion.groupGetPosition(...);`
*   **Reactivity**:
    *   UI components subscribe to stores (`RobotModelStore`, `RobotPositionStore`, `SystemService` for global flags) for reactive updates.
    *   Stores can subscribe to each other for dependent data (e.g., `RobotModelStore` to `RobotPositionStore` for position to update orientations).
    *   `SystemService` will react to changes in `ServerStore` (for connection) and its own `isSimulationMode` to provide the correct service instance. If `isSimulationMode` changes, consumers requesting services will get the new appropriate instance.

## 7. Benefits of this Architecture

*   **Clear Separation**: Each component has a focused role.
*   **Testability**:
    *   UI can be tested against `SimulationService`.
    *   Stores can be unit-tested by mocking `SystemService` or the `IMotionService` interface.
    *   `MotionService` and `SimulationService` can be tested independently.
*   **Maintainability**: Changes to simulation logic are contained within `SimulationService`. Changes to hardware communication are in `MotionService`.
*   **Flexibility**: Easy to introduce new simulated behaviors or even different real hardware services by implementing `IMotionService`.
*   **Reduced Complexity in Consumers**: Consumers of motion services don't need to know if they are talking to a real or simulated backend.

## 8. High-Level Implementation Steps

1.  **Define `IMotionService` Interface**: Create `motion.interface.ts` with all public methods of the current `MotionService`.
2.  **Create/Refactor `SystemService`**:
    *   Implement global state management (`isSimulationMode`, `isServerConnected` derived from `ServerStore`).
    *   Implement `getMotionService()` factory method.
3.  **Adapt `MotionService`**: Make it implement `IMotionService`. No changes to its core logic.
4.  **Create Initial `SimulationService`**:
    *   Implement `IMotionService`.
    *   Implement `groupGetPosition()` with basic simulation logic.
    *   Implement other methods to throw "Not Implemented".
5.  **Refactor/Create `RobotPositionStore`**:
    *   Remove direct dependency on `MotionService`.
    *   Use `SystemService.getMotionService()` to get the motion provider.
    *   Implement the mode-dependent update logic (sim/live/disconnected).
6.  **Refactor `sim3d.ts` to `RobotModelStore`**:
    *   Clarify its responsibilities (owning `RobotModel`, orientations).
    *   Adjust dependencies (e.g., subscribe to `RobotPositionStore` for position).
7.  **Update Consumers**: Any UI components or other services/stores currently using `MotionService` directly or `sim3d.ts` for position will need to be updated to use the new stores and service access patterns.
8.  **Testing**: Thoroughly test all modes of operation.

This architectural plan provides a solid roadmap for enhancing the application's structure and preparing it for future growth.
