# Refactoring Plan: Simulation, Server, and Service Architecture

## 1. Introduction

This document outlines an architectural refactoring plan for the robot controller frontend using Svelte 5's runes pattern. The primary goals are to:
- Enhance modularity and separation of concerns using pure functions and runes.
- Improve testability by decoupling components from direct hardware/simulation dependencies.
- Establish clear data ownership and flow using Svelte 5's reactive patterns.
- Create a flexible foundation for future expansion of simulation capabilities and application features.

This plan addresses the need for a robust way to handle different operational modes (simulation vs. live server connection) while fully leveraging Svelte 5's runes pattern for state management and reactivity.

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

The proposed architecture introduces a renamed `SystemStore` (from `server.ts`) as the central hub for global state and service provisioning. Other stores will focus on specific domains (robot model, robot position), and services will provide concrete implementations for real hardware interaction or simulation.

**(Conceptual Diagram - Text Representation)**

```
+---------------------+     +---------------------+     +-----------------------+
|     UI Components   |<--->| RobotPositionStore  |<--->|    IMotionService     |
+---------------------+     |(manages position,   |     |(Interface: Real/Sim)  |
                            | tracking logic)     |     +-----------^-----------+
                              +----^-----------^----+                 |
                                   |           |                      | (provided by)
+---------------------+            |           |           +----------+----------+
| RobotModelStore     |<-----------+           +---------->|    SystemStore      |
|(manages RobotModel, |                                    |(Global State,        |
| orientations)       |                                    | Service Provider)   |
+---------------------+                                    +----------+----------+
                                                                       |
                                       +-------------------------------+--------------------------------+
                                       |                               |                                
                             +---------v----------+      +-------------v-----------+      
                             |   MotionService    |      |   SimulationService    |      
                             |(Real API calls,    |      |(Simulated API calls,   |      
                             | implements         |      | implements             |      
                             | IMotionService)    |      | IMotionService)        |      
                             +--------------------+      +-----------------------+
```

## 5. Key Components & Responsibilities

### 5.1. `SystemStore` (Renamed from `ServerStore`)
*   **Location**: `src/lib/stores/system.ts` (renamed from `server.ts`)
*   **Role**:
    *   Central hub for managing critical global application state using Svelte 5 runes.
    *   Pure function that returns a store object with reactive state.
    *   Service Provider to expose appropriate service instances (real vs. simulated).
*   **Global State**:
    *   `$state isSimulationMode: boolean`: The SSOT for simulation mode.
    *   `$derived isConnected: boolean`: Derived connection status.
    *   `$derived connectionStatus: string`: Detailed connection status.
    *   `$state serverAddress: string`: Server connection details.
    *   `$state serverPort: string`: Server connection details.
    *   `$state softwareVersion: string | null`: Server version info.
*   **Service Provisioning**:
    *   `getMotionService()`: Pure function that returns appropriate `IMotionService` based on current state.
*   **Reactivity Pattern**:
    *   Uses `$derived` for computed values.
    *   Uses `$effect` for side effects like connection attempts.
    *   Uses `$state` for mutable state.
*   **Interaction**: 
    *   Other stores use runes to subscribe to state.
    *   Components use runes to access reactive values.

### 5.2. Stores vs. Services: Architectural Principles
*   **Stores**: Used for reactive state management that UI components and other stores can subscribe to.
    *   Follow Svelte's store pattern with `subscribe`, `set`, and `update` methods.
    *   Examples: `SystemStore`, `RobotModelStore`, `RobotPositionStore`.
*   **Services**: Used for operations and actions rather than state management.
    *   Implement interfaces that define their behavior.
    *   Can be swapped based on application mode (real vs. simulation).
    *   Examples: `MotionService`, `SimulationService`.
*   **Dependency Flow**: 
    *   Stores may depend on other stores and services.
    *   Services should generally not depend on stores directly (receive necessary data as parameters).
    *   UI components subscribe to stores for reactive updates.

### 5.3. `RobotModelStore`
*   **Location**: `src/lib/stores/robotModel.store.ts` (Refactored from `sim3d.ts`)
*   **Role**: Pure function that manages robot model state using Svelte 5 runes.
*   **State**:
    *   `$state currentModel: RobotModel | null`: The active robot model object.
    *   `$state modelName: string | null`: Name of the loaded model.
    *   `$state selectedGroupIndex: number`: Currently selected motion group.
*   **Derived State**:
    *   `$derived partOrientations: RobotPartOrientations | null`: Calculated based on model and position.
*   **Reactivity Pattern**:
    *   Uses `$derived` for model calculations.
    *   Uses `$effect` for model loading side effects.
    *   Uses `$state` for mutable model state.
*   **Methods**:
    *   Pure functions that modify state:
        *   `loadModel()`
        *   `disposeModel()`
        *   `setSelectedGroupIndex()`

### 5.4. `RobotPositionStore`
*   **Location**: `src/lib/stores/robotPosition.store.ts` (New or refactored)
*   **Role**: Pure function that manages robot position state using Svelte 5 runes.
*   **State**:
    *   `$state currentPosition: { jointPos: number[], worldPos: number[], rz: number } | null`
    *   `$state isTracking: boolean`
    *   `$state lastError: string | null`
    *   `$state positionUpdateFlag: number`
*   **Dependencies**:
    *   Uses runes to subscribe to `SystemStore` for global state.
    *   Uses runes to subscribe to `RobotModelStore` for model state.
*   **Reactivity Pattern**:
    *   Uses `$effect` for position tracking intervals.
    *   Uses `$derived` for position updates.
    *   Uses `$state` for mutable position state.
*   **Position Update Logic**:
    *   Pure function that determines appropriate service based on mode.
    *   Uses `$effect` for periodic updates.
    *   Uses `$derived` for position calculations.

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

## 6. Data Flow & Interactions (Svelte 5 Runes Pattern)

*   **Initialization**: `SystemStore` initializes using runes pattern.
*   **Service Consumption**:
    *   Stores use runes to access services from `SystemStore`.
    *   Example: `const motion = $derived(() => systemStore.getMotionService());`
*   **Reactivity Pattern**:
    *   UI components use runes to subscribe to stores.
    *   Stores use `$derived` for reactive dependencies.
    *   `$effect` handles side effects like position tracking.
*   **State Flow**:
    *   Pure functions handle state updates.
    *   Runes manage reactivity.
    *   No manual subscriptions needed.

## 7. Benefits of this Architecture

*   **Clear Separation**: Each component has a focused role.
*   **Testability**:
    *   UI can be tested against `SimulationService`.
    *   Stores can be unit-tested by mocking `SystemService` or the `IMotionService` interface.
    *   `MotionService` and `SimulationService` can be tested independently.
*   **Maintainability**: Changes to simulation logic are contained within `SimulationService`. Changes to hardware communication are in `MotionService`.
*   **Flexibility**: Easy to introduce new simulated behaviors or even different real hardware services by implementing `IMotionService`.
*   **Reduced Complexity in Consumers**: Consumers of motion services don't need to know if they are talking to a real or simulated backend.

## 8. High-Level Implementation Steps (Svelte 5 Runes Pattern)

1.  **Define `IMotionService` Interface**: Create `motion.interface.ts` with all public methods of the current `MotionService`.
2.  **Rename and Refactor `server.ts` to `system.ts`**:
    *   Rename to better reflect its role as the central system state manager.
    *   Convert to runes pattern using `$state`, `$derived`, and `$effect`.
    *   Implement `getMotionService()` as a pure function.
3.  **Adapt `MotionService`**: Make it implement `IMotionService`. No changes to its core logic.
4.  **Create Initial `SimulationService`**:
    *   Implement `IMotionService`.
    *   Implement `groupGetPosition()` with basic simulation logic.
    *   Implement other methods to throw "Not Implemented".
5.  **Refactor/Create `RobotPositionStore`**:
    *   Convert to runes pattern using `$state` for position.
    *   Use `$derived` for position updates.
    *   Use `$effect` for tracking intervals.
6.  **Refactor `sim3d.ts` to `RobotModelStore`**:
    *   Convert to runes pattern using `$state` for model.
    *   Use `$derived` for orientations.
    *   Use `$effect` for model loading.
7.  **Update Consumers**: Any UI components or other stores currently using traditional stores will need to be updated to use runes pattern.
8.  **Testing**: Thoroughly test all modes of operation with runes pattern.

This architectural plan provides a solid roadmap for enhancing the application's structure and preparing it for future growth.
