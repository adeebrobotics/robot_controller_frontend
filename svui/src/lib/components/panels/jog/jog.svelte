<script lang="ts">
  import PositionCard from './components/PositionCard.svelte';
  import JogTabs from './components/JogTabs.svelte';
  import { getAxisConfig, getAxisSettings } from '$lib/config/jog-config';
  import { jogService } from '$lib/services/jog.service';
  import type { JogPanelState } from './types/jog-panel.types';
  import { onMount, onDestroy } from 'svelte';
  import { controllerStatus } from '$lib/stores/controller/status.svelte';
  import { roboVizStore } from '$lib/stores/roboViz/index.svelte';
  import { get } from 'svelte/store';
  import { motionServiceProvider } from '$lib/stores/system/services';
  import { motionService } from '$lib/services/motion.service';
  import { config } from '$lib/stores/controller/config.svelte';
  import { Badge } from '$lib/components/ui/badge';
  import { Button } from '$lib/components/ui/button';
  import { AlertCircle, CheckCircle, Loader2, X } from '@lucide/svelte';

  // Simple jog panel state - no position data stored here
  let jogState = $state({
    activeTab: 'axis' as 'world' | 'axis',
    stepSize: 'medium' as 'small' | 'medium' | 'large',
    isMoving: false,
    lastError: null as string | null,
    servoStatus: {
      checking: false,
      allEnabled: false,
      failedAxes: [] as number[],
      message: null as string | null
    },
    // ADD THIS:
    servoControls: {
      individualAxes: [] as boolean[],  // per-axis servo states
      worldGroupEnabled: false,          // all servos for world jog
      isOperating: false                 // loading state during operations
    }
  });

  // Get current position from controller status store
  const storePosition = $derived(controllerStatus.currentPosition());

  // Extract world position for PositionCard
  const worldPosition = $derived({
    x: storePosition?.worldPos?.[0] ?? 0,
    y: storePosition?.worldPos?.[1] ?? 0,
    z: storePosition?.worldPos?.[2] ?? 0,
    rz: storePosition?.worldPos?.[3] ?? 0
  });

  // Extract joint positions for AxisJogTab - dynamic array
  const jointPosition = $derived(storePosition?.jointAngles ?? []);

  // Generate axis settings - dynamic based on actual number of axes
  const dynamicAxisSettings = $derived(getAxisSettings(jointPosition));

  onMount(() => {
    console.log('Jog Panel - onMount');
    const numAxes = config.configuration()?.axes?.length || 0;
    jogState.servoControls.individualAxes = new Array(numAxes).fill(false);
    updatePositionTracking();
    // REMOVE: checkServoStatus(); - now manual control only
  });

  /**
   * Read the current status from the server and update the controller status store
   */
  async function refreshStatus() {
    console.log('Jog Panel - refreshStatus called');
    
    try {
      // Status is automatically updated by the controller status store
      // This function is kept for compatibility but delegates to the store
      const currentStatus = controllerStatus.currentStatus();
      console.log('Jog Panel - Current status from store:', currentStatus);
    } catch (error) {
      console.error('Jog Panel - Failed to refresh status:', error);
    }
  }
  
  /**
   * Start status tracking via controller status store
   */
  function updatePositionTracking() {
    console.log('Jog Panel - Starting status tracking via controller status store');
    controllerStatus.startStatusTracking();
    
    // Debug: Check current status store state immediately
    const currentStatus = controllerStatus.currentStatus();
    const currentPos = controllerStatus.currentPosition();
    console.log('Jog Panel - Current status store state:', currentStatus);
    console.log('Jog Panel - Current position from status store:', currentPos);
  }

  /**
   * Check servo status for all axes and enable them if needed
   */
  async function checkServoStatus() {
    console.log('Jog Panel - Checking servo status for all axes');
    
    jogState.servoStatus.checking = true;
    jogState.servoStatus.failedAxes = [];
    jogState.servoStatus.message = null;
    
    try {
      // Get the number of axes from configuration
      const axesConfig = config.configuration()?.axes || [];
      const numAxes = axesConfig.length;
      
      if (numAxes === 0) {
        jogState.servoStatus.message = 'No axes configured';
        jogState.servoStatus.allEnabled = false;
        return;
      }
      
      console.log(`Jog Panel - Found ${numAxes} axes, checking servo status`);
      
      // Try to enable servos for all axes
      const servoPromises = [];
      for (let i = 0; i < numAxes; i++) {
        servoPromises.push(enableAxisServo(i));
      }
      
      const results = await Promise.allSettled(servoPromises);
      
      // Check results
      const failedAxes: number[] = [];
      results.forEach((result, index) => {
        if (result.status === 'rejected') {
          failedAxes.push(index);
          console.error(`Jog Panel - Failed to enable servo for axis ${index}:`, result.reason);
        }
      });
      
      jogState.servoStatus.failedAxes = failedAxes;
      jogState.servoStatus.allEnabled = failedAxes.length === 0;
      
      if (failedAxes.length > 0) {
        jogState.servoStatus.message = `Failed to enable servos for axes: ${failedAxes.join(', ')}`;
        console.warn('Jog Panel - Some servos failed to enable:', failedAxes);
      } else {
        jogState.servoStatus.message = 'All axis servos enabled successfully';
        console.log('Jog Panel - All axis servos enabled successfully');
      }
      
    } catch (error) {
      console.error('Jog Panel - Error checking servo status:', error);
      jogState.servoStatus.message = 'Error checking servo status';
      jogState.servoStatus.allEnabled = false;
    } finally {
      jogState.servoStatus.checking = false;
    }
  }

  /**
   * Enable servo for a specific axis
   */
  async function enableAxisServo(axisIndex: number): Promise<void> {
    try {
      const response = await motionService.axisServo(axisIndex, true);
      if (!response.success) {
        throw new Error(`Servo enable failed for axis ${axisIndex}`);
      }
      console.log(`Jog Panel - Servo enabled for axis ${axisIndex}`);
    } catch (error) {
      console.error(`Jog Panel - Failed to enable servo for axis ${axisIndex}:`, error);
      throw error;
    }
  }

  /**
   * Handle individual axis servo toggle
   */
  async function handleAxisServoToggle(axisIndex: number, enabled: boolean) {
    jogState.servoControls.isOperating = true;
    try {
      const response = await motionService.axisServo(axisIndex, enabled);
      if (response.success) {
        jogState.servoControls.individualAxes[axisIndex] = enabled;
        console.log(`Axis ${axisIndex} servo ${enabled ? 'enabled' : 'disabled'}`);
      } else {
        jogState.servoStatus.message = `Failed to ${enabled ? 'enable' : 'disable'} servo for axis ${axisIndex}`;
      }
    } catch (error) {
      jogState.servoStatus.message = `Error toggling servo for axis ${axisIndex}`;
    } finally {
      jogState.servoControls.isOperating = false;
    }
  }

  /**
   * Handle world jog group servo toggle
   */
  async function handleWorldServoToggle(enabled: boolean) {
    jogState.servoControls.isOperating = true;
    jogState.servoStatus.checking = true;
    
    try {
      if (enabled) {
        // Enable all axes servos
        const axesConfig = config.configuration()?.axes || [];
        const servoPromises = axesConfig.map((_, i) => enableAxisServo(i));
        const results = await Promise.allSettled(servoPromises);
        
        const failedAxes = results
          .map((result, index) => result.status === 'rejected' ? index : -1)
          .filter(i => i >= 0);
        
        if (failedAxes.length === 0) {
          jogState.servoControls.worldGroupEnabled = true;
          jogState.servoStatus.message = 'All servos enabled';
          jogState.servoStatus.allEnabled = true;
        } else {
          jogState.servoStatus.message = `Failed to enable servos for axes: ${failedAxes.join(', ')}`;
          jogState.servoStatus.allEnabled = false;
        }
      } else {
        // Disable all axes servos
        const axesConfig = config.configuration()?.axes || [];
        const servoPromises = axesConfig.map((_, i) => 
          motionService.axisServo(i, false)
        );
        await Promise.allSettled(servoPromises);
        
        jogState.servoControls.worldGroupEnabled = false;
        jogState.servoStatus.message = 'All servos disabled';
        jogState.servoStatus.allEnabled = false;
      }
    } catch (error) {
      jogState.servoStatus.message = 'Error toggling servos';
    } finally {
      jogState.servoControls.isOperating = false;
      jogState.servoStatus.checking = false;
    }
  }



  async function handleMoveToPosition(position: { x: number; y: number; z: number; rz: number }) {
    if (jogState.isMoving) return;
    
    console.log('Move to position requested:', position);
    jogState.isMoving = true;
    jogState.lastError = null;
    
    try {
      // Use backend API to move to world position
      const targetPosition = [position.x, position.y, position.z, position.rz];
      const result = await motionService.groupMoveToPosition(
        0,           // Group 0 for main robot group
        targetPosition, // World coordinates array
        'World',     // World coordinate system
        8            // Precision (default value from config)
      );
      
      if (result.success) {
        console.log('Successfully moved to position');
      } else {
        jogState.lastError = result.error || 'Failed to move to specified position';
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

  function handleStepSizeChange(stepSize: 'small' | 'medium' | 'large') {
    jogState.stepSize = stepSize;
    jogService.setStepSize(stepSize);
    console.log('Step size changed to:', stepSize);
  }

  async function handleAxisMove(axis: string, value: number) {
    if (jogState.isMoving) return;
    
    console.log(`Axis move requested: ${axis} = ${value}`);
    jogState.isMoving = true;
    jogState.lastError = null;
    
    try {

        // Live mode - use real jog service
        jogService.queueAxisMovement(axis, value);
        
        // Position will be updated automatically via the position store reactive effect
        
        console.log(`Successfully queued jog ${axis}: ${value}`);
      
    } catch (error) {
      jogState.lastError = `An error occurred while jogging ${axis}`;
      console.error('Jog move error:', error);
    } finally {
      jogState.isMoving = false;
    }
  }

  async function handleWorldMove(axis: string, value: number) {
    if (jogState.isMoving) return;
    
    console.log(`World move requested: ${axis} = ${value}`);
    jogState.isMoving = true;
    jogState.lastError = null;
    
    try {
      // Create movement array for group movement
      const movement = [0, 0, 0, 0]; // [x, y, z, rz]
      
      // Map axis name to array index
      const axisMap: Record<string, number> = {
        'x': 0,
        'y': 1, 
        'z': 2,
        'rz': 3
      };
      
      const axisIndex = axisMap[axis];
      if (axisIndex !== undefined) {
        movement[axisIndex] = value;
        
        // Use group relative movement for world coordinates
        const result = await motionService.groupMoveRelative(
          0,           // Group 0 for main robot group
          movement,    // World coordinate movement array
          'World',     // World coordinate system
          8            // Precision (default value from config)
        );
        
        if (result.success) {
          console.log(`Successfully moved ${axis} by ${value} in world coordinates`);
        } else {
          jogState.lastError = result.error || `Failed to move ${axis} in world coordinates`;
        }
      } else {
        jogState.lastError = `Unknown world axis: ${axis}`;
      }
      
    } catch (error) {
      jogState.lastError = `An error occurred while moving ${axis} in world coordinates`;
      console.error('World move error:', error);
    } finally {
      jogState.isMoving = false;
    }
  }

  function handleErrorDismiss() {
    jogState.lastError = null;
  }

  function handleServoStatusDismiss() {
    jogState.servoStatus.message = null;
  }
  

  

</script>
<div class="flex flex-col h-full w-full gap-2 p-2">
  <!-- Development Mode Toggle - Hidden for now -->
  <!-- <DevModeToggle onModeChange={handleModeChange} /> -->
  
  <!-- Servo Status Display -->
  {#if jogState.servoStatus.checking}
    <div class="flex items-center gap-2 p-2 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
      <Loader2 class="h-4 w-4 animate-spin text-blue-600" />
      <span class="text-sm text-blue-700 dark:text-blue-300">Checking servo status...</span>
    </div>
  {:else if jogState.servoStatus.message}
    <div class="flex items-center justify-between gap-2 p-2 rounded-lg {jogState.servoStatus.allEnabled ? 'bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800' : 'bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800'}">
      <div class="flex items-center gap-2">
        {#if jogState.servoStatus.allEnabled}
          <CheckCircle class="h-4 w-4 text-green-600" />
          <span class="text-sm text-green-700 dark:text-green-300">{jogState.servoStatus.message}</span>
        {:else}
          <AlertCircle class="h-4 w-4 text-red-600" />
          <span class="text-sm text-red-700 dark:text-red-300">{jogState.servoStatus.message}</span>
        {/if}
      </div>
      <Button 
        variant="ghost" 
        size="sm" 
        class="h-6 w-6 p-0"
        onclick={handleServoStatusDismiss}
        title="Dismiss"
      >
        <X class="h-3 w-3" />
      </Button>
    </div>
  {/if}
  
  <!-- Position Card - Top Section -->
  <PositionCard 
    position={worldPosition}
    isMoving={jogState.isMoving}
    onMoveTo={handleMoveToPosition}
  />
  
  <!-- Jog Controls - Bottom Section (flex-1 to take remaining space) -->
  <div class="flex-1 min-h-0">
    <JogTabs 
      activeTab={jogState.activeTab}
      stepSize={jogState.stepSize}
      axisSettings={dynamicAxisSettings}
      currentPosition={jointPosition}
      isMoving={jogState.isMoving}
      lastError={jogState.lastError}
      servoControls={jogState.servoControls}
      onTabChange={handleTabChange}
      onStepSizeChange={handleStepSizeChange}
      onAxisMove={handleAxisMove}
      onWorldMove={handleWorldMove}
      onErrorDismiss={handleErrorDismiss}
      onAxisServoToggle={handleAxisServoToggle}
      onWorldServoToggle={handleWorldServoToggle}
    />
  </div>
  
</div>