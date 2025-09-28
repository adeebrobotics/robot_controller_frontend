# WorldJogTab - Simplified Architecture Design

## Overview

The WorldJogTab component is being redesigned to provide a simplified, more intuitive interface for world coordinate jogging. This document outlines the architecture for replacing the complex handle-based system with clickable arrow tips and discrete step size controls.

## Design Goals

### Primary Objectives
- **Simplify User Interaction**: Replace draggable handles with simple clickable arrow tips
- **Discrete Step Control**: Add explicit step size buttons (Small/Medium/Large) like AxisJogTab
- **Maximize Code Reuse**: Leverage existing axis system (90%+ reuse)
- **Maintain Visual Consistency**: Keep the same 3D perspective and axis layout
- **Preserve Functionality**: Maintain all current movement capabilities with simpler UX

### User Experience Improvements
- **Reduced Complexity**: No dragging, no handle positioning - just click to move
- **Clear Step Sizes**: Visible step size selection with immediate feedback
- **Consistent Interface**: Matches AxisJogTab button paradigm
- **Better Accessibility**: Larger click targets, clearer interaction model

## Architecture Design

### Component Reuse Strategy (90% Existing Code)

**Existing Systems to Reuse:**
```typescript
// Already perfect for our needs
MarkerAxisFactory.createAxis()     // ✅ Creates clickable marker axes
AxesManager                        // ✅ Handles click detection & events
MarkerLinearAxis                   // ✅ X, Y, Z axes with arrow markers
MarkerTiltedCircleAxis            // ✅ RZ rotational axis with markers
```

**Key Insight**: The current `MarkerLinearAxis` and `MarkerTiltedCircleAxis` classes already implement exactly what we need - clickable markers at axis endpoints. We just need to hide the handles and add step size controls.

### New Component Structure

```typescript
// WorldJogTab.svelte - Simplified Implementation
interface Props {
  stepSize: 'small' | 'medium' | 'large';     // Step size selection
  isMoving: boolean;                           // Movement state
  lastError: string | null;                   // Error display
  onStepSizeChange: (size) => void;           // Step size handler
  onAxisMove: (axis: string, value: number) => void; // Movement handler
  onErrorDismiss?: () => void;                // Error dismissal
}
```

### Implementation Plan

#### Phase 1: Step Size Controls (NEW - 10%)
```svelte
<!-- Copy from AxisJogTab.svelte -->
<div class="flex gap-2">
  {#each ['small', 'medium', 'large'] as size}
    <Button 
      variant={stepSize === size ? 'default' : 'outline'} 
      disabled={isMoving}
      onclick={() => onStepSizeChange(size)}
    >
      {size} ({getStepSizeDisplayText(size)})
    </Button>
  {/each}
</div>
```

#### Phase 2: Axis Configuration (MODIFIED - 5%)
```typescript
// Hide handles by setting radius to 0
const handleConfig: HandleConfig = {
  radius: 0,              // Hide draggable handles
  strokeWidth: 0,         // No handle stroke
  color: '#transparent',  // Invisible handles
  relPosition: 0,         // Centered (unused)
  animationDuration: 0    // No handle animation
};

// Axes creation remains identical
const xAxis = MarkerAxisFactory.createAxis(
  'x', 'X', '#dc2626', xAxisParams, 
  handleConfig, null, handleMarkerClick  // Only marker clicks
);
```

#### Phase 3: Step Size Integration (MODIFIED - 5%)
```typescript
function handleMarkerClick(event: MarkerClickEvent) {
  // Map step size to movement amount
  const stepSizes = {
    small: { linear: 1, angular: 0.1 },
    medium: { linear: 10, angular: 1 },
    large: { linear: 100, angular: 10 }
  };
  
  const isLinear = ['x', 'y', 'z'].includes(event.axisName);
  const stepValue = isLinear ? 
    stepSizes[stepSize].linear : 
    stepSizes[stepSize].angular;
    
  const movement = event.direction === 'positive' ? stepValue : -stepValue;
  onAxisMove(event.axisName, movement);
}
```

## Technical Implementation Details

### Marker System Reuse

**Current Marker System** (Already Implemented):
- `StepMarker` interface with position, value, stepLevel
- `MarkerClickEvent` with axisName, stepValue, direction
- Click detection with `isPointInMarker()`
- Visual feedback with marker highlighting

**Integration Points**:
```typescript
// Existing marker creation (MarkerLinearAxis)
protected initializeStepMarkers(): void {
  this.stepMarkers = [
    // Positive direction markers (arrow tips)
    { id: 'pos-1', stepLevel: 1, section: 'positive', ... },
    { id: 'pos-2', stepLevel: 2, section: 'positive', ... },
    { id: 'pos-3', stepLevel: 3, section: 'positive', ... },
    // Negative direction markers (arrow tips)  
    { id: 'neg-1', stepLevel: 1, section: 'negative', ... },
    { id: 'neg-2', stepLevel: 2, section: 'negative', ... },
    { id: 'neg-3', stepLevel: 3, section: 'negative', ... },
  ];
}
```

### Canvas Layout (UNCHANGED - 85%)

**Coordinate System** (Reused):
```typescript
// Existing coordinate calculations
function getAxesCoords(hAngle: number, center: [number, number], axisLength: number) {
  const l = axisLength;
  const ct = Math.cos(hAngle);
  const st = Math.sin(hAngle);
  
  // X, Y, Z axis coordinates (unchanged)
  const xAx: [number, number][] = [[center[0] - l * ct, center[1] - l * st], 
                                   [center[0] + l * ct, center[1] + l * st]];
  // ... Y and Z axes
  return {x: xAx, y: yAx, z: zAx};
}
```

**Axis Parameters** (Reused):
```typescript
// Linear axes (X, Y, Z) - unchanged
const xAxisParams: LinearAxisParams = {
  type: 'linear',
  start: axCoords.x[0],
  end: axCoords.x[1]
};

// Rotational axis (RZ) - unchanged  
const rzAxisParams: TiltedCircleAxisParams = {
  type: 'tiltedCircle',
  center: [centerX, centerY + 100],
  radius: 50,
  tiltAngle: tiltAngle + 30 - 90,
  startAngle: 150,
  endAngle: 390
};
```

## Component Interface

### Props Interface
```typescript
interface WorldJogTabProps {
  stepSize: 'small' | 'medium' | 'large';
  isMoving: boolean;
  lastError: string | null;
  onStepSizeChange: (stepSize: 'small' | 'medium' | 'large') => void;
  onAxisMove: (axis: string, value: number) => void;
  onErrorDismiss?: () => void;
}
```

### Event Handling
```typescript
// Step size change (NEW)
function handleStepSizeChange(size: 'small' | 'medium' | 'large') {
  onStepSizeChange(size);
}

// Marker click (MODIFIED)
function handleMarkerClick(event: MarkerClickEvent) {
  const stepValue = getStepValueForAxis(stepSize, event.axisName);
  const movement = event.direction === 'positive' ? stepValue : -stepValue;
  onAxisMove(event.axisName, movement);
}
```

## Visual Design

### Layout Structure
```
┌─────────────────────────────────────┐
│ Step Size Controls                  │
│ [Small] [Medium] [Large]           │
├─────────────────────────────────────┤
│                                     │
│        Canvas Area (420x420)        │
│                                     │
│     Y↗    ↑Z                       │
│        ╲  │                        │
│         ╲ │                        │
│    ←X────●────X→                   │
│         ╱ │                        │
│        ╱  │                        │
│     ↙Y    ↓Z                       │
│                                     │
│           ○ RZ ○                   │
│                                     │
├─────────────────────────────────────┤
│ Error Display (if any)              │
├─────────────────────────────────────┤
│ Instructions                        │
└─────────────────────────────────────┘
```

### Visual Elements
- **Step Size Buttons**: Same styling as AxisJogTab
- **Axes**: Same colors (X=Red, Y=Green, Z=Blue, RZ=Purple)
- **Arrow Tips**: Clickable markers at axis endpoints
- **No Handles**: Clean, minimal appearance
- **Hover Effects**: Highlight clickable areas

## Migration Strategy

### Phase 1: Create New Component
1. Copy WorldJog3HandleTab.svelte to WorldJogTab.svelte
2. Add step size button UI from AxisJogTab
3. Modify handleConfig to hide handles
4. Update click handler to use step sizes

### Phase 2: Integration Testing
1. Test with existing jog panel state management
2. Verify step size integration
3. Test all axis movements (X, Y, Z, RZ)
4. Validate error handling

### Phase 3: Replacement
1. Update jog.svelte to use new WorldJogTab
2. Remove WorldJog3HandleTab references
3. Update documentation

## Benefits of This Architecture

### Development Benefits
- **90% Code Reuse**: Minimal new code required
- **Proven System**: Built on tested axis framework
- **Type Safety**: Full TypeScript integration
- **Maintainable**: Clear separation of concerns

### User Benefits  
- **Simpler Interaction**: Click instead of drag
- **Clear Feedback**: Visible step sizes
- **Consistent UX**: Matches AxisJogTab paradigm
- **Better Accessibility**: Larger click targets

### Technical Benefits
- **Performance**: No complex drag calculations
- **Reliability**: Less complex interaction logic
- **Extensibility**: Easy to add new step sizes
- **Testability**: Simpler interaction model

## Implementation Effort

**Total Effort**: ~2-3 hours
- **Step Size UI**: 30 minutes (copy from AxisJogTab)
- **Handle Configuration**: 15 minutes (modify config)
- **Click Handler**: 45 minutes (integrate step logic)
- **Testing & Integration**: 60 minutes (verify functionality)
- **Documentation**: 30 minutes (update comments)

**Risk Level**: Low (90% existing code reuse)

## Conclusion

This architecture leverages the robust, tested axis system already in place while providing a significantly simplified user experience. By reusing 90% of the existing code and only modifying the interaction model, we achieve maximum reliability with minimal development effort.

The result will be a more intuitive, accessible, and maintainable world jog interface that aligns with the overall application design patterns.
