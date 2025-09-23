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

### 2. Position Synchronization

**Real-time Updates**:
- Position queries use `groupGetCurrPosInst` for immediate feedback
- Short cache window (brief caching) handles backend busy states
- UI binds reactively to position state changes

**Coordinate Mapping**:
```typescript
// Backend response → UI state
worldPos: [x, y, z, rx, ry, rz] → { x, y, z, rz }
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

## File Reference Quick Guide

```
src/lib/components/panels/jog/
├── jog.svelte                 # Main panel container
├── types/
│   └── jog-panel.types.ts     # Type definitions
└── components/                # Subcomponents (PositionCard, JogTabs, etc.)

src/lib/services/
├── jog.service.ts            # Command queuing and coordination
└── motion.service.ts         # Motion API abstraction

src/lib/api/
├── base.ts                   # Base API client (Axios)
└── server.ts                 # High-level server interface

src/routes/api/[...slug]/
└── +server.ts                # SvelteKit backend proxy
```

## Related Documentation

- **API Services Architecture**: `docs/architecture/api_services_arch.md`
- **Backend API Routing**: `docs/architecture/backend_api_routing_architecture.md` 
- **Robot Model Architecture**: `docs/architecture/robot_model_architecture.md`
- **Frontend Services Overview**: `docs/architecture/frontend-services.md`

---

*This document should be updated when making significant changes to the jog panel architecture or adding new functionality.*
