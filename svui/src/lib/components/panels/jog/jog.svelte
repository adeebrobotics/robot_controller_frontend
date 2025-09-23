<script lang="ts">
  import PositionCard from './components/PositionCard.svelte';
  import ActionCard from './components/ActionCard.svelte';
  import JogTabs from './components/JogTabs.svelte';
  import DevModeToggle from './components/DevModeToggle.svelte';
  import { INITIAL_STATE } from './types/mock-data';
  import { mockJogService } from './services/mock-jog.service';
  import { jogService } from '$lib/services/jog.service';
  import type { JogPanelState } from './types/jog-panel.types';
  import { onMount, onDestroy } from 'svelte';
  import { position } from '$lib/stores/roboViz/position.svelte';
  import { roboVizStore } from '$lib/stores/roboViz/index.svelte';
  import { get } from 'svelte/store';
  import { motionServiceProvider } from '$lib/stores/system/services';
  import { motionService } from '$lib/services/motion.service';

  // Component state using Svelte 5 runes
  let jogState = $state<JogPanelState>({ ...INITIAL_STATE });
  
  // Mode state - defaults to live mode (false = live, true = mock)
  let mockMode = $state(false);

  // Position update interval for mock mode only
  let mockPositionUpdateInterval: number | null = null;

  onMount(() => {
    console.log('Jog Panel - onMount, initial state:', {
      mockMode,
      initialPosition: jogState.currentPosition
    });
    
    refreshPosition();
    
    return () => {
      if (mockPositionUpdateInterval) {
        clearInterval(mockPositionUpdateInterval);
      }
    };
  });

  /**
   * Read the current position from the motion service and update the position store
   */
  async function refreshPosition() {
    console.log('Jog Panel - refreshPosition called, mode:', mockMode);
    
    try {
      if (mockMode) {
        // Mock mode - get position from mock service and update position store
        const currentPos = await mockJogService.getCurrentPosition();
        
        // Convert jog position format to PositionData format for position store
        const positionData = {
          jointAngles: [0, 0, 0, 0, 0, 0], // Mock joint angles
          worldPos: [currentPos.x, currentPos.y, currentPos.z, currentPos.rz],
          timestamp: Date.now()
        };
        
        position.updatePosition(positionData);
        console.log('Jog Panel - Mock position updated in store:', positionData);
      } else {
        // Live mode - get position directly from motion service
        const response = await motionService.groupGetPosition(0); // Default group index 0
        
        if (response.success && response.data) {
          position.updatePosition(response.data);
          console.log('Jog Panel - Live position updated in store:', response.data);
        } else {
          console.error('Jog Panel - Failed to get position from motion service:', response.error);
        }
      }
    } catch (error) {
      console.error('Jog Panel - Failed to refresh position:', error);
    }
  }
  
  /**
   * Start or stop position tracking based on current mode
   */
  function updatePositionTracking() {
    console.log('Jog Panel - updatePositionTracking called, mode:', mockMode);
    
    // Clear any existing mock timer
    if (mockPositionUpdateInterval) {
      clearInterval(mockPositionUpdateInterval);
      mockPositionUpdateInterval = null;
    }
    
    if (mockMode) {
      // Mock mode - start our own timer
      console.log('Jog Panel - Starting mock position updates');
      startMockPositionUpdates();
    } else {
      // Live mode - ensure position store tracking is active
      console.log('Jog Panel - Starting live position tracking via position store');
      roboVizStore.startPositionTracking();
      
      // Debug: Check current position store state immediately
      const currentPos = roboVizStore.currentPosition();
      console.log('Jog Panel - Current position store state:', currentPos);
    }
  }
  
  /**
   * Start position updates for mock mode only
   */
  function startMockPositionUpdates() {
    mockPositionUpdateInterval = setInterval(async () => {
      if (!jogState.isMoving && mockMode) {
        try {
          const currentPos = await mockJogService.getCurrentPosition();
          // Update jogState with a new object to trigger reactivity
          jogState = {
            ...jogState,
            currentPosition: currentPos
          };
          updatePositionStore(currentPos);
        } catch (error) {
          console.error('Failed to update mock position:', error);
          jogState.lastError = 'Failed to update position';
        }
      }
    }, 1000) as unknown as number;
  }

  /**
   * Update the position store with the jog panel's position
   */
  function updatePositionStore(jogPosition: typeof jogState.currentPosition) {
    try {
      // Convert jog panel position format to position store format
      position.updatePosition(jogPosition);
    } catch (error) {
      console.error('Failed to update position store:', error);
    }
  }

  async function handleZeroPosition() {
    if (jogState.isMoving) return;
    
    console.log('Zero position requested');
    jogState.isMoving = true;
    jogState.lastError = null;
    
    try {
      if (mockMode) {
        // Mock mode - use mock service
        const result = await mockJogService.moveToZero();
        
        if (result.success) {
          // Update jogState with a new object to trigger reactivity
          jogState = {
            ...jogState,
            currentPosition: result.position
          };
          updatePositionStore(result.position);
          console.log('Successfully moved to zero (mock):', result.position);
        } else {
          jogState.lastError = result.error || 'Failed to move to zero position';
        }
      } else {
        // Live mode - use backend API to calibrate worldpos zero
        const motionService = get(motionServiceProvider);
        const result = await motionService.groupZero(0); // Group 0 for main robot group
        
        if (result.success) {
          // After zeroing, refresh position from backend
          const positionResult = await motionService.groupGetPosition(0);
          if (positionResult.success && positionResult.data) {
            const pos = positionResult.data;
            const newPosition = {
              x: pos.worldPos[0] || 0,
              y: pos.worldPos[1] || 0,
              z: pos.worldPos[2] || 0,
              rz: pos.worldPos[3] || 0
            };
            
            jogState = {
              ...jogState,
              currentPosition: newPosition
            };
            updatePositionStore(newPosition);
            console.log('Successfully zeroed position (live):', newPosition);
          }
        } else {
          jogState.lastError = result.error || 'Failed to zero position';
        }
      }
    } catch (error) {
      jogState.lastError = 'An error occurred while zeroing position';
      console.error('Zero position error:', error);
    } finally {
      jogState.isMoving = false;
    }
  }

  async function handleMoveToPosition(position: typeof jogState.currentPosition) {
    if (jogState.isMoving) return;
    
    console.log('Move to position requested:', position);
    jogState.isMoving = true;
    jogState.lastError = null;
    
    try {
      if (mockMode) {
        // Mock mode - use mock service
        const result = await mockJogService.moveToPosition(position);
        
        if (result.success) {
          jogState = {
            ...jogState,
            currentPosition: result.position
          };
          updatePositionStore(result.position);
          console.log('Successfully moved to position (mock):', result.position);
        } else {
          jogState.lastError = result.error || 'Failed to move to specified position';
        }
      } else {
        // Live mode - use backend API to move to worldpos+rz
        const targetPosition = [position.x, position.y, position.z, position.rz];
        const result = await motionService.groupMoveToPosition(
          0,           // Group 0 for main robot group
          targetPosition, // [x, y, z, rz] coordinates
          'World',     // World coordinate system
          8            // Precision (default value from config)
        );
        
        if (result.success) {
          // After moving, refresh position from backend to confirm
          const positionResult = await motionService.groupGetPosition(0);
          if (positionResult.success && positionResult.data) {
            const pos = positionResult.data;
            const newPosition = {
              x: pos.worldPos[0] || 0,
              y: pos.worldPos[1] || 0,
              z: pos.worldPos[2] || 0,
              rz: pos.worldPos[3] || 0
            };
            
            jogState = {
              ...jogState,
              currentPosition: newPosition
            };
            updatePositionStore(newPosition);
            console.log('Successfully moved to position (live):', newPosition);
          }
        } else {
          jogState.lastError = result.error || 'Failed to move to specified position';
        }
      }
    } catch (error) {
      jogState.lastError = 'An error occurred while moving to position';
      console.error('Move to position error:', error);
    } finally {
      jogState.isMoving = false;
    }
  }

  function handleTabChange(tab: 'world' | 'axis') {
    jogState.activeTab = tab;
    console.log('Tab changed to:', tab);
  }

  function handleStepSizeChange(stepSize: typeof jogState.stepSize) {
    jogState.stepSize = stepSize;
    console.log('Step size changed to:', stepSize);
  }

  async function handleAxisMove(axis: string, value: number) {
    if (jogState.isMoving) return;
    
    console.log(`Axis move requested: ${axis} = ${value}`);
    jogState.isMoving = true;
    jogState.lastError = null;
    
    try {
      if (mockMode) {
        // Mock mode - use mock service
        const result = await mockJogService.jogMove(axis, value);
        
        if (result.success) {
          jogState.currentPosition = result.newPosition;
          updatePositionStore(result.newPosition);
          console.log(`Successfully jogged ${axis}:`, result.newPosition);
        } else {
          jogState.lastError = result.error || `Failed to jog ${axis}`;
        }
      } else {
        // Live mode - use real jog service
        jogService.queueAxisMovement(axis, value);
        
        // Position will be updated automatically via the position store reactive effect
        
        console.log(`Successfully queued jog ${axis}: ${value}`);
      }
    } catch (error) {
      jogState.lastError = `An error occurred while jogging ${axis}`;
      console.error('Jog move error:', error);
    } finally {
      jogState.isMoving = false;
    }
  }

  function handleErrorDismiss() {
    jogState.lastError = null;
  }
  
  /**
   * Handle mode change from DevModeToggle
   */
  function handleModeChange(newMockMode: boolean) {
    mockMode = newMockMode;
    console.log(`Jog panel mode changed to: ${mockMode ? 'Mock' : 'Live'}`);
    
    // Update position tracking method when mode changes
    updatePositionTracking();
  }
  
  // Track last position to prevent unnecessary updates
  let lastPositionTimestamp = 0;
  
  /**
   * Reactive effect to sync position from position store in live mode
   */
  $effect(() => {
    if (!mockMode) {
      // Live mode - subscribe to position store updates
      const currentPosition = roboVizStore.currentPosition();
      
      if (currentPosition) {
        // The position store contains RobotPosition format: { worldPos: [x, y, z], jointAngles: [...], timestamp: ... }
        const pos = currentPosition as any;
        
        // Only update if timestamp changed (avoid excessive updates)
        if (pos.timestamp && pos.timestamp === lastPositionTimestamp) {
          return;
        }
        lastPositionTimestamp = pos.timestamp || Date.now();
        
        if (pos.worldPos && Array.isArray(pos.worldPos) && pos.worldPos.length >= 3) {
          // Convert from RobotPosition.worldPos array to jog panel format
          const newPosition = {
            x: pos.worldPos[0] || 0,  // x coordinate
            y: pos.worldPos[1] || 0,  // y coordinate  
            z: pos.worldPos[2] || 0,  // z coordinate
            rz: pos.worldPos[3] || 0  // rotation (if available)
          };

          // Update jogState with a new object to trigger reactivity
          jogState = {
            ...jogState,
            currentPosition: newPosition
          };
          
        } else if (typeof pos === 'object' && ('x' in pos || 'y' in pos || 'z' in pos)) {
          // Fallback: direct object format (for compatibility)
          const newPosition = {
            x: pos.x || 0,
            y: pos.y || 0,
            z: pos.z || 0,
            rz: pos.rz || pos.rx || 0
          };
          
          console.log('Jog Panel - Updating position (direct):', {
            from: jogState.currentPosition,
            to: newPosition
          });
          
          // Update jogState with a new object to trigger reactivity
          jogState = {
            ...jogState,
            currentPosition: newPosition
          };
          
        } else {
          console.warn('Jog Panel - Unknown position format:', pos);
        }
      }
    }
  });

</script>
<div class="flex flex-col h-full w-full gap-2 p-2">
  <!-- Development Mode Toggle -->
  <DevModeToggle onModeChange={handleModeChange} />
  
  <!-- Position Card - Top Section -->
  <PositionCard 
    position={jogState.currentPosition}
    isMoving={jogState.isMoving}
    onMoveTo={handleMoveToPosition}
  />
  
  <!-- Jog Controls - Bottom Section (flex-1 to take remaining space) -->
  <div class="flex-1 min-h-0">
    <JogTabs 
      activeTab={jogState.activeTab}
      stepSize={jogState.stepSize}
      axisSettings={jogState.axisSettings}
      currentPosition={jogState.currentPosition}
      isMoving={jogState.isMoving}
      lastError={jogState.lastError}
      onTabChange={handleTabChange}
      onStepSizeChange={handleStepSizeChange}
      onAxisMove={handleAxisMove}
      onErrorDismiss={handleErrorDismiss}
    />
  </div>

    
  <!-- Action Card - Below Position -->
  <ActionCard 
    isMoving={jogState.isMoving}
    onZero={handleZeroPosition}
  />
  
</div>