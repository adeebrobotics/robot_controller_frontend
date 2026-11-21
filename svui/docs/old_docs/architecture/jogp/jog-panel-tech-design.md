# Jog Panel - Technical Design Documentation

## Overview

The Jog Panel is a real-time motion control interface that enables operators to manually jog the robot in both world coordinates and individual axis modes. This document provides comprehensive technical details for developers working on or extending the jog panel functionality.

## Architecture Summary

The jog panel follows a layered architecture with clear separation of concerns:

```
UI Layer (jog.svelte)
    ↓
Service Layer (jog.service.ts, motion.service.ts)
    ↓
API Layer (server.ts, base.ts)
    ↓
Backend Proxy (+server.ts)
    ↓
Rust Backend
```

## Core Components

### 1. UI Container (`jog.svelte`)

**Purpose**: Main panel container managing local state and coordinating subcomponents.

**Key Responsibilities**:
- Manages `JogPanelState` using Svelte 5 runes
- Orchestrates communication between subcomponents
- Handles error states and loading indicators
- Maintains position display synchronization
- Coordinates Move To functionality between PositionCard and motion services

**State Structure**:
```typescript
interface JogPanelState {
  currentPosition: { x: number, y: number, z: number, rz: number }
  activeTab: 'world' | 'axis'
  stepSize: 'small' | 'medium' | 'large' | 'xlarge'
  isMoving: boolean
  lastError: string | null
  axisSettings: AxisSettings
}
```

**Critical Implementation Details**:
- Uses Svelte 5 runes for reactive state management
- Position updates are atomic to prevent UI jitter
- Error states disable controls to prevent concurrent operations

### 2. Jog Service (`jog.service.ts`)

**Purpose**: Command queuing and coordination layer between UI and motion service.

**Key Features**:
- **Movement Queue**: Ensures only one jog command executes at a time
- **Batch Processing**: Prevents command overlap and ensures motion completion
- **Step Size Mapping**: Translates UI step sizes to actual movement distances

**Critical Methods**:
```typescript
async queueAxisMovement(axis: string, value: number): Promise<void>
```
- Queues movement commands to prevent race conditions
- Computes relative movement vectors based on axis and step size
- Handles motion completion waiting

**Queue Implementation**:
- FIFO queue with atomic operations
- Blocks new commands until current movement completes
- Automatic position refresh after each movement

### 3. Motion Service (`motion.service.ts`)

**Purpose**: High-level motion API abstraction providing robot control primitives.

**Core Operations**:
- `groupMoveRelative()`: Relative movements in world/joint coordinates
- `groupMoveToPosition()`: Absolute positioning
- `groupZero()`: Set coordinate system zero
- `groupGetPosition()`: Real-time position queries
- `groupWaitForMotion()`: Motion completion synchronization

**Data Flow**:
1. Receives high-level commands from jog service
2. Translates to backend API calls via server.ts
3. Handles response normalization and error translation
4. Returns standardized `RobotPosition` objects

## Data Flow Patterns

### 1. Relative Jog Flow

```
User Input (arrow/button) 
    → UI Handler (onAxisMove)
    → Jog Service (queueAxisMovement)
    → Motion Service (groupMoveRelative)
    → API Client (groupMoveRel)
    → Backend Execution
    → Motion Completion Wait
    → Position Refresh
    → UI State Update
```

### 2. Move To Flow (Updated)

```
User Clicks "Move To" Button
    → PositionCard toggles edit mode
    → Position values become editable inputs (defaulting to current position)
    → User edits values directly in position display
    → User clicks "Move" or "Reset"
    → Motion Service (groupMoveToPosition)
    → Backend Execution
    → Position Refresh
    → Edit mode closes
```

### 3. Position Synchronization

**Real-time Updates**:
- Position queries use `groupGetCurrPosInst` for immediate feedback
- Short cache window (brief caching) handles backend busy states
- UI binds reactively to position state changes

**Coordinate Mapping**:
```typescript
// Backend response → UI state
worldPos: [x, y, z, rx, ry, rz] → { x, y, z, rz }
```

**Precision Formatting**:
```typescript
// Display formatting with hardware-appropriate precision
distances: Math.round(value) // 1mm precision
angles: value.toFixed(1)     // 0.1° precision
```

## Key Technical Decisions

### 1. Concurrency Control

**Problem**: Preventing overlapping jog commands that could cause erratic motion.

**Solution**: 
- Single-threaded jog queue in `JogService`
- UI state (`isMoving`) blocks new commands
- Motion completion verification before next command

### 2. State Management Strategy

**Approach**: Local panel state with service-layer coordination

**Rationale**:
- Immediate UI responsiveness
- Isolated from global application state
- Position synchronization through service calls

### 3. Error Handling Pattern

**Layered Error Handling**:
- Backend errors → Motion Service (retry logic)
- Service errors → Jog Service (queue cleanup)
- Service errors → UI (user feedback, control disable)

## Performance Considerations

### 1. Position Query Optimization

- **Instant Queries**: `group_get_curr_pos_inst` with brief caching
- **Selective Updates**: Only refresh position after movement completion
- **Debounced Updates**: Prevent excessive position polling

### 2. UI Responsiveness

- **Optimistic Updates**: UI shows movement intent immediately
- **Atomic State Updates**: Svelte 5 runes minimize re-renders
- **Loading States**: Clear visual feedback during operations

## Integration Points

### 1. API Layer Integration

**Server Interface** (`server.ts`):
- Provides high-level robot control methods
- Handles request serialization and queuing
- Implements POST→GET polling patterns for long operations

**Backend Proxy** (`+server.ts`):
- SvelteKit API route handling
- Request proxying to Rust backend
- Response transformation and error handling

### 2. External System Integration

**RoboViz 3D Visualization**:
- Consumes position data from motion service
- Independent of jog panel state
- Updates reactively to position changes

## Development Guidelines

### 1. Adding New Jog Modes

1. Extend `JogPanelState` interface with new mode
2. Add UI tab/controls in appropriate subcomponent
3. Implement command translation in `JogService`
4. Add motion service method if needed
5. Update error handling paths

### 2. Modifying Step Sizes

1. Update step size definitions in types
2. Modify mapping logic in `JogService.queueAxisMovement`
3. Update UI controls and labels
4. Test with actual robot motion limits

### 3. Error State Extensions

1. Define new error types in jog types
2. Add error handling in service layer
3. Update UI error display logic
4. Ensure proper error recovery flows

## Testing Considerations

### 1. Service Layer Testing

- Mock motion service for unit tests
- Test queue behavior under concurrent operations
- Verify error propagation and recovery

### 2. UI Testing

- Test reactive state updates
- Verify control disable/enable logic
- Test error display and recovery

### 3. Integration Testing

- End-to-end jog command flow
- Position synchronization accuracy
- Error handling across all layers

## Common Pitfalls

### 1. Race Conditions

**Issue**: Multiple jog commands executing simultaneously
**Prevention**: Always use the jog service queue, never bypass it

### 2. Position Drift

**Issue**: UI position becoming out of sync with actual robot position
**Prevention**: Always refresh position after movements, handle backend busy states

### 3. Error Recovery

**Issue**: Panel stuck in error state after transient failures
**Prevention**: Implement proper error cleanup and state reset mechanisms

## Recent Architecture Updates (September 2025)

### Major UI/UX Improvements

1. **Unified Position Display & Move To Interface**:
   - Position display boxes become editable inputs when "Move To" is clicked
   - Eliminated separate input form for cleaner UX
   - Default values set to current position for intuitive editing

2. **Enhanced Position Display**:
   - Labels moved inside colored boxes for better visual integration
   - Theme-aware colors with full dark mode support
   - Hardware-appropriate precision formatting (1mm distances, 0.1° angles)

3. **Simplified Action Interface**:
   - Removed handle positions display (no longer needed)
   - Removed reset markers functionality (will be reimplemented with draggable handles)
   - ActionCard simplified to contain only Zero button

4. **Improved User Guidance**:
   - Added contextual edit prompt: "Edit the values below and click Move"
   - Reset button restores to current position (not zeros)

### Complete Axis Jog System Refactor (September 2025)

**Major architectural change**: The axis jog system was completely redesigned to control individual joint axes instead of world coordinates.

#### Key Changes:

1. **Configuration-Driven Architecture**:
   - Axis configuration now pulls from actual controller configuration store (`controllerStore.getAxes()`)
   - Dynamic axis generation supports any number of axes defined in config
   - Automatic detection of linear vs rotational axes using `linear` property

2. **Individual Joint Axis Control**:
   - **Position Source**: Changed from `worldPos` to `jointAngles` for direct axis control
   - **API Integration**: Uses individual `axisMoveRelative()` and `axisZero()` APIs
   - **Dynamic Mapping**: Axis names (axis0, axis1, etc.) map directly to axis indices

3. **Proper Step Size Management**:
   - **Linear axes**: 1mm, 10mm, 100mm step sizes
   - **Angular axes**: 0.1°, 1°, 10° step sizes
   - **Automatic selection**: Uses axis `linear` property to choose appropriate steps

4. **Enhanced Data Structures**:
   ```typescript
   // New position interface for individual axes
   interface PositionData {
     axis0: number;  // Joint 1 angle (degrees) or position (mm)
     axis1: number;  // Joint 2 angle (degrees) or position (mm)
     axis2: number;  // Joint 3 angle (degrees) or position (mm)
     axis3: number;  // Joint 4 angle (degrees) or position (mm)
     axis4: number;  // Joint 5 angle (degrees) or position (mm)
   }
   ```

5. **Zero Functionality**:
   - Replaced reset button with individual axis zero commands
   - Each axis can be zeroed independently using `zeroAxis(axisName)`
   - Direct API integration with `motionService.axisZero(axisIndex)`

6. **Dynamic Configuration Functions**:
   - `getAxisConfig()`: Generates axis configuration from controller store
   - `getAxisSettings()`: Creates axis settings with proper min/max limits
   - `getInitialPositionData()`: Generates position structure for any number of axes
   - Missing axis value handling with console warnings

#### Technical Implementation:

```typescript
// Dynamic axis index extraction
const axisIndex = parseInt(axisName.replace('axis', ''));

// Configuration-driven axis properties
const axes = controllerStore.getAxes();
const axis = axes[axisIndex];
const isLinear = axis?.linear || false;
```

This refactor ensures the axis jog system correctly controls individual joint axes as intended, rather than attempting world coordinate movements through individual axis APIs.

### Component Architecture Changes

**PositionCard** (Enhanced):
- Now contains integrated Move To functionality
- Supports editable mode for position values
- Manages Move To state and form submission

**PositionDisplay** (Major Update):
- Supports both display and editable modes
- Implements precision formatting rules
- Theme-aware styling with dark mode support

**ActionCard** (Simplified):
- Reduced to Zero button only
- Move To functionality moved to PositionCard

**WorldJogTab** (Cleaned):
- Handle positions display removed
- Reset markers functionality removed
- Simplified to core jog canvas functionality

## File Reference Quick Guide

```
src/lib/components/panels/jog/
├── jog.svelte                 # Main panel container
├── types/
│   ├── jog-panel.types.ts     # Type definitions (updated for axis control)
│   └── mock-data.ts           # Configuration functions and dynamic axis generation
└── components/                # Subcomponents
    ├── PositionCard.svelte    # Position display + Move To (integrated)
    ├── PositionDisplay.svelte # Editable position values with precision formatting
    ├── ActionCard.svelte      # Simplified (Zero button only)
    ├── JogTabs.svelte         # World/Axis jog controls
    ├── AxisJogTab.svelte      # Individual axis control interface
    └── WorldJogTab.svelte     # Canvas jog interface (simplified)

src/lib/services/
├── jog.service.ts            # Individual axis command queuing and coordination
└── motion.service.ts         # Motion API abstraction

src/lib/stores/controller/
├── index.svelte.ts           # Controller store exports
├── axis.svelte.ts            # Axis configuration management
└── config.svelte.ts          # Main configuration store

src/lib/api/
├── base.ts                   # Base API client (Axios)
└── server.ts                 # High-level server interface

src/routes/api/[...slug]/
└── +server.ts                # SvelteKit backend proxy

docs/impl_plans/
└── precision_formatting_rules.md # Precision standards documentation
```

### New Configuration Functions (mock-data.ts):
- `getAxisConfig()`: Dynamic axis configuration from controller store
- `getAxisSettings()`: Axis limits and settings generation
- `getInitialPositionData()`: Position structure for any number of axes
- `getStepSizeForAxis()`: Step size selection based on linear/angular type

## Related Documentation

- **API Services Architecture**: `docs/architecture/api_services_arch.md`
- **Backend API Routing**: `docs/architecture/backend_api_routing_architecture.md` 
- **Robot Model Architecture**: `docs/architecture/robot_model_architecture.md`
- **Frontend Services Overview**: `docs/architecture/frontend-services.md`
- **Precision Formatting Rules**: `docs/impl_plans/precision_formatting_rules.md`
- **Jog Panel UI Improvements**: `docs/impl_plans/jog_panel_ui_improvements.md`

---

*This document was last updated September 2025 to reflect major UI/UX improvements and component architecture changes.*
