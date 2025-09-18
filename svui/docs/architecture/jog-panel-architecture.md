# Jog Panel Architecture Documentation

## Overview

The Jog Panel is a critical component of the robot controller frontend that provides manual robot movement control through both world coordinates and individual axis manipulation. This document serves as a comprehensive guide for future engineering teams who need to understand, maintain, or extend the jog panel functionality.

## Architecture Overview

The jog panel follows a modular, component-based architecture built with SvelteKit and TypeScript. It implements a clear separation of concerns with dedicated layers for UI components, state management, services, and type definitions.

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Jog Panel (jog.svelte)                  │
│  ┌─────────────────┐ ┌─────────────────┐ ┌───────────────┐ │
│  │  PositionCard   │ │    JogTabs      │ │  ActionCard   │ │
│  │                 │ │                 │ │               │ │
│  │ - Current Pos   │ │ ┌─────────────┐ │ │ - Zero Pos    │ │
│  │ - Movement      │ │ │ WorldJogTab │ │ │ - Move To     │ │
│  │   Status        │ │ │             │ │ │               │ │
│  │                 │ │ └─────────────┘ │ │               │ │
│  │                 │ │ ┌─────────────┐ │ │               │ │
│  │                 │ │ │ AxisJogTab  │ │ │               │ │
│  │                 │ │ │             │ │ │               │ │
│  │                 │ │ └─────────────┘ │ │               │ │
│  └─────────────────┘ └─────────────────┘ └───────────────┘ │
└─────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                    Service Layer                            │
│  ┌─────────────────┐ ┌─────────────────┐ ┌───────────────┐ │
│  │ MockJogService  │ │   JogService    │ │ MotionService │ │
│  │                 │ │                 │ │               │ │
│  │ - Dev/Testing   │ │ - Production    │ │ - Robot API   │ │
│  │ - Simulation    │ │ - Queue Mgmt    │ │ - Commands    │ │
│  └─────────────────┘ └─────────────────┘ └───────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## Component Structure

### Core Components

#### 1. Main Jog Panel (`jog.svelte`)
**Location**: `/svui/src/lib/components/panels/jog/jog.svelte`

The root component that orchestrates the entire jog panel functionality.

**Key Responsibilities:**
- State management using Svelte 5 runes (`$state`)
- Periodic position updates (1-second intervals)
- Movement command coordination
- Error handling and user feedback
- Component composition and layout

**State Management:**
```typescript
let jogState = $state<JogPanelState>({
  currentPosition: PositionData,
  activeTab: 'world' | 'axis',
  stepSize: 'small' | 'medium' | 'large' | 'xlarge',
  isMoving: boolean,
  lastError: string | null,
  axisSettings: AxisConfig
});
```

**Key Methods:**
- `handleZeroPosition()`: Moves robot to zero position
- `handleMoveToPosition()`: Moves robot to specified coordinates
- `handleAxisMove()`: Executes axis-specific movements
- `handleTabChange()`: Switches between world/axis jog modes
- `startPositionUpdates()`: Manages periodic position polling

#### 2. Position Card (`PositionCard.svelte`)
**Location**: `/svui/src/lib/components/panels/jog/components/PositionCard.svelte`

Displays current robot position and movement status.

**Features:**
- Real-time position display (X, Y, Z, RZ)
- Movement status indicator
- Color-coded axis values
- Responsive layout

#### 3. Jog Tabs (`JogTabs.svelte`)
**Location**: `/svui/src/lib/components/panels/jog/components/JogTabs.svelte`

Container component that manages the tabbed interface between World and Axis jog modes.

**Features:**
- Tab switching with visual indicators
- Props delegation to child tabs
- Consistent styling and layout
- Error state propagation

#### 4. World Jog Tab (`WorldJogTab.svelte`)
**Location**: `/svui/src/lib/components/panels/jog/components/WorldJogTab.svelte`

Provides visual, canvas-based robot control using interactive axis representations.

**Key Features:**
- HTML5 Canvas-based visualization (420x420px)
- Interactive axis handles with drag/click functionality
- Real-time visual feedback
- 3D-style axis representation with tilt effects
- Marker-based movement system

**Canvas Architecture:**
- Uses `AxesManager` for coordinate system management
- `MarkerAxisFactory` for creating interactive axis elements
- Color-coded axes: X (red), Y (green), Z (blue), RZ (purple)
- Supports both drag and click interactions

**Technical Implementation:**
```typescript
// Axis initialization
const axesManager = new AxesManager(canvas, handleAxisChange);
const xAxis = MarkerAxisFactory.createAxis('x', 'X', '#dc2626', params, config);
```

#### 5. Axis Jog Tab (`AxisJogTab.svelte`)
**Location**: `/svui/src/lib/components/panels/jog/components/AxisJogTab.svelte`

Provides traditional button-based axis control with step size configuration.

**Features:**
- Individual axis controls (X, Y, Z, RZ)
- Step size selection (small, medium, large, xlarge)
- Directional movement buttons (+/-)
- Axis limits and safety constraints

#### 6. Action Card (`ActionCard.svelte`)
**Location**: `/svui/src/lib/components/panels/jog/components/ActionCard.svelte`

Contains high-level movement actions and utilities.

**Features:**
- Zero position command
- Move to specific position
- Movement status awareness
- Error handling integration

## Data Flow Architecture

### State Management Flow

```
User Interaction
       │
       ▼
Component Event Handler
       │
       ▼
State Update (Svelte Runes)
       │
       ▼
Service Layer Call
       │
       ▼
API Request/Mock Response
       │
       ▼
State Synchronization
       │
       ▼
UI Re-render
```

### Movement Command Flow

1. **User Input**: Click/drag on canvas or button press
2. **Event Handling**: Component captures interaction
3. **State Validation**: Check if robot is currently moving
4. **Service Call**: Route to appropriate service method
5. **API Communication**: Send command to robot backend
6. **Response Processing**: Handle success/error states
7. **State Update**: Update position and status
8. **UI Feedback**: Reflect changes in interface

### Position Polling System

The jog panel implements a continuous position polling mechanism:

```typescript
// Polling interval: 1000ms
positionUpdateInterval = setInterval(async () => {
  if (!jogState.isMoving) {
    const position = await mockJogService.getCurrentPosition();
    jogState.currentPosition = position;
  }
}, 1000);
```

**Design Rationale:**
- Prevents polling during active movements
- Ensures UI reflects actual robot position
- Handles network interruptions gracefully

## Service Layer Architecture

### MockJogService (`mock-jog.service.ts`)
**Purpose**: Development and testing environment simulation

**Key Features:**
- Singleton pattern implementation
- Simulated API delays for realistic testing
- Position state management
- Error simulation capabilities
- Movement validation and limits

**Methods:**
- `getCurrentPosition()`: Returns current robot position
- `moveToZero()`: Simulates zero position movement
- `jogMove(axis, value)`: Simulates axis movement
- `moveToPosition(position)`: Simulates absolute positioning

### JogService (`jog.service.ts`)
**Purpose**: Production service for real robot communication

**Key Features:**
- Queue-based movement management
- Integration with MotionService
- Step size configuration
- Error handling and recovery
- State synchronization with robot

**Architecture Patterns:**
- Singleton pattern for global state management
- Observer pattern via Svelte stores
- Command pattern for movement operations
- Queue pattern for movement sequencing

## Type System

### Core Types (`jog-panel.types.ts`)

```typescript
interface PositionData {
  x: number;
  y: number; 
  z: number;
  rz: number;
}

interface JogPanelState {
  currentPosition: PositionData;
  activeTab: 'world' | 'axis';
  stepSize: 'small' | 'medium' | 'large' | 'xlarge';
  isMoving: boolean;
  lastError: string | null;
  axisSettings: AxisConfiguration;
}
```

### Configuration Types

```typescript
interface StepSizeConfig {
  small: number;    // 1mm
  medium: number;   // 5mm
  large: number;    // 10mm
  xlarge: number;   // 25mm
}

interface AxisConfig {
  key: string;
  label: string;
  color: 'red' | 'green' | 'blue' | 'purple';
  unit: string;
}
```

## Error Handling Strategy

### Error Propagation Chain

1. **Service Level**: Catch API/network errors
2. **Component Level**: Handle service errors
3. **State Level**: Store error messages
4. **UI Level**: Display user-friendly messages

### Error Types Handled

- **Network Errors**: Connection failures, timeouts
- **Validation Errors**: Invalid positions, out-of-bounds movements
- **Robot Errors**: Hardware failures, safety violations
- **State Errors**: Concurrent movement attempts

### Error Recovery Mechanisms

- Automatic retry for transient errors
- User-initiated error dismissal
- State reset capabilities
- Graceful degradation to mock mode

## Integration Points

### External Dependencies

1. **Motion Service**: Robot command execution
2. **RoboViz Store**: 3D visualization synchronization
3. **API Layer**: Backend communication
4. **UI Components**: Shared component library

### Configuration Integration

The jog panel integrates with the global configuration system:
- Robot model-specific limits
- User preference persistence
- Development mode toggles
- Safety constraint enforcement

## Performance Considerations

### Optimization Strategies

1. **Canvas Rendering**: Efficient redraw cycles
2. **Event Debouncing**: Prevent excessive API calls
3. **State Batching**: Group related updates
4. **Memory Management**: Proper cleanup on component destruction

### Resource Management

- Canvas context cleanup on unmount
- Interval clearing for position updates
- Event listener removal
- Service instance disposal

## Development and Testing

### Mock Service Implementation

The mock service provides:
- Realistic movement simulation
- Configurable delays and errors
- State persistence across sessions
- Development mode indicators

### Testing Strategies

1. **Unit Tests**: Individual component logic
2. **Integration Tests**: Service communication
3. **E2E Tests**: Complete user workflows
4. **Performance Tests**: Canvas rendering efficiency

## Future Enhancement Opportunities

### Planned Improvements

1. **Real-time Position Streaming**: WebSocket-based updates
2. **Advanced Visualization**: 3D robot model integration
3. **Gesture Controls**: Touch and swipe support
4. **Macro Recording**: Movement sequence automation
5. **Safety Zones**: Visual boundary enforcement

### Extensibility Points

1. **Custom Axis Types**: Additional coordinate systems
2. **Plugin Architecture**: Third-party extensions
3. **Theme System**: Customizable visual styles
4. **Configuration Profiles**: User-specific settings

## Troubleshooting Guide

### Common Issues

1. **Canvas Not Rendering**
   - Check canvas element binding
   - Verify AxesManager initialization
   - Ensure proper cleanup on unmount

2. **Position Updates Failing**
   - Verify service connectivity
   - Check polling interval configuration
   - Review error handling in position updates

3. **Movement Commands Not Working**
   - Confirm robot connection status
   - Check movement state validation
   - Review service layer error logs

### Debug Tools

- Browser developer console logging
- Component state inspection
- Service layer debugging
- Network request monitoring

## Conclusion

The jog panel represents a sophisticated, well-architected component that balances usability, performance, and maintainability. Its modular design, comprehensive error handling, and clear separation of concerns make it both robust for production use and extensible for future enhancements.

Future teams should focus on maintaining the established patterns while considering the identified enhancement opportunities to continue evolving this critical piece of the robot control interface.
