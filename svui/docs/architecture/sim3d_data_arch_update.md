# Sim3D Architecture Simplification

## Current Issues

1. **Dual State Management**: Both store and model manage position state
2. **Mixed Responsibilities**: Store handles position tracking, model updates, and 3D visualization
3. **Redundant Methods**: `getCurrentModel()` and `get3DModel()` are identical
4. **Complex Coupling**: Position tracking tightly coupled to store lifecycle
5. **Expensive UI Reactivity**: UI watches entire objects causing unnecessary re-renders

## Proposed Architecture

### 1. Store: State Management + Position Tracking + Update Flags

**Responsibilities:**
- Hold current model reference
- Store current position data
- Handle position tracking (since it owns position state)
- Manage targeted update flags for UI reactivity
- Expose simple getters/setters
- No 3D visualization logic

**Changes Required:**
```typescript
// REMOVE from RobotStore interface:
- get3DModel() // Duplicate of getCurrentModel()
- initializePositionTracking() // Move logic into existing methods

// ADD to RobotStore interface:
- hasVisualUpdates(): boolean
- clearVisualUpdates(): void

// REMOVE from store implementation:
- model.updateVisuals() calls
- Complex position updater configuration in separate method

// KEEP simplified interface:
interface RobotStore {
  loadModel(modelName: string): Promise<RobotModel>;
  getCurrentModel(): RobotModel | null;
  getModelName(): string | null;
  updatePosition(position: RobotPosition): void;
  getCurrentPosition(): RobotPosition | null;
  startPositionTracking(): void;  // KEEP - store owns position
  stopPositionTracking(): void;   // KEEP - store owns position
  isPositionTrackingActive(): boolean; // KEEP
  hasVisualUpdates(): boolean;    // NEW - flag for UI reactivity
  clearVisualUpdates(): void;     // NEW - clear update flag
  setSelectedGroupIndex(index: number): void;
  getSelectedGroupIndex(): number;
  reset(): void;
}

// Store state enhancement:
interface UnifiedStoreState {
  currentModel: RobotModel | null;
  modelName: string | null;
  currentPosition: RobotPosition | null;
  selectedGroupIndex: number;
  isActive: boolean;
  hasVisualUpdates: boolean;  // NEW - targeted reactivity flag
}
```

### 2. Model: Use Existing Interface (No Changes)

**Current Capabilities (Already Available):**
- `getPartOrientations(position: RobotPosition): RobotPartOrientations`
- `getNextSamplePosition(delta?: number): Record<string, any> | null`
- Other existing methods

**Changes Required:**
```typescript
// REMOVE from RobotModel interface:
- updateVisuals(position: RobotPosition) // No longer called by store

// NO NEW METHODS ADDED - use existing interface
// UI will use existing getPartOrientations() for 3D updates
```

### 3. UI Layer: Targeted Reactivity + 3D Scene Management

**Responsibilities:**
- Use targeted reactivity (watch flags, not objects)
- Orchestrate position tracking (call store.startPositionTracking())
- Handle 3D visualization using model.getPartOrientations()
- Separate rendering loop from update detection

**Targeted Reactivity Implementation:**
```typescript
// IMPROVED: Watch specific flags instead of entire objects
<script lang="ts">
  // Derived flags for targeted reactivity
  let visualUpdateFlag = $derived(robotStore.hasVisualUpdates());
  let isRunning = $derived($serverStore.is3DSimRunning);
  let isInitialized = $state(false);
  
  // Effect 1: Handle visual updates (only when flag changes)
  $effect(() => {
    if (!isInitialized || !isRunning || !visualUpdateFlag) return;
    
    const model = robotStore.getCurrentModel();
    const position = robotStore.getCurrentPosition();
    
    if (model && position && renderer) {
      // Use existing model method for calculations
      const orientations = model.getPartOrientations(position);
      
      // Update renderer with new orientations
      renderer.updateRobotVisuals(orientations);
      
      // Clear the flag to prevent unnecessary re-runs
      robotStore.clearVisualUpdates();
    }
  });
  
  // Effect 2: Continuous rendering loop (separate from updates)
  $effect(() => {
    if (!renderer || !isRunning) return;
    
    let animationId: number;
    function animate() {
      renderer.render();
      animationId = requestAnimationFrame(animate);
    }
    animationId = requestAnimationFrame(animate);
    
    return () => cancelAnimationFrame(animationId);
  });
  
  // Effect 3: Initialization (only when splash screen closes)
  $effect(() => {
    if (!showSplashScreen && !isInitialized) {
      initializeSimulation();
    }
  });
</script>
```

**Splash Screen Simplification:**
```typescript
// Single point of position tracking initialization
function closeSplashScreen() {
  serverStore.set3DSimRunning(true);
  
  // Only start position tracking when closing splash
  if (robotStore.getCurrentModel()) {
    robotStore.startPositionTracking();
    logger.info('Position tracking started');
  }
  
  onclose?.();
}

// Remove duplicate robotStore.startPositionTracking() calls from connectToServer()
```

## Data Flow Simplification

**Before:**
```
PositionUpdater → Store → Model.updateVisuals() → 3D Scene
```

**After (Improved):**
```
Store.positionTracking → Store.updatePosition() (sets hasVisualUpdates flag) → 
UI watches hasVisualUpdates flag → UI calls model.getPartOrientations() → 
UI updates renderer → UI calls clearVisualUpdates()
```

## Performance Benefits

### **Targeted Reactivity:**
- **Before**: UI watches entire `robotModel` object (expensive)
- **After**: UI watches boolean `hasVisualUpdates` flag (cheap)

### **Separated Concerns:**
- **Update Detection**: Flag-based, only when position changes
- **Rendering Loop**: Continuous, smooth animation
- **Initialization**: Event-based, triggered by user action

### **Reduced Computation:**
- No expensive `JSON.stringify()` comparisons
- No manual change detection logic
- Direct use of existing model methods

## Files to Modify

### `src/lib/stores/sim3d.ts`
- Remove `get3DModel()` method (duplicate)
- Add `hasVisualUpdates()` and `clearVisualUpdates()` methods
- Modify `updatePosition()` to set `hasVisualUpdates: true`
- Simplify `loadModel()` - remove model.updateVisuals() calls
- Remove `initializePositionTracking()` - integrate logic into existing methods
- Keep position tracking methods (start/stop/isActive)

### `src/lib/robo_models/interfaces/robot_model.ts`
- Remove `updateVisuals()` method only
- **No new methods added** - use existing interface

### `src/lib/components/panels/sim3d/sim3d.svelte`
- Replace complex $effect with targeted flag watching
- Separate update detection from rendering loop
- Remove expensive JSON position comparisons
- Use `model.getPartOrientations()` directly

### `src/lib/components/splash/splash_screen.svelte`
- Remove duplicate `robotStore.startPositionTracking()` calls
- Single initialization point in `closeSplashScreen()`

## Benefits

1. **Clear Separation**: Store = state + tracking, Model = calculations, UI = visualization
2. **Use Existing APIs**: No new model methods, leverage current interface
3. **Simplified Coupling**: Remove visual update coupling from store
4. **Targeted Reactivity**: Watch flags, not objects - better performance
5. **Maintainability**: Reduced complexity while keeping familiar APIs
6. **Performance**: Eliminate expensive comparisons and unnecessary re-renders
