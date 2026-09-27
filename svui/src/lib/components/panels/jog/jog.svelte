<script lang="ts">
  import PositionCard from './components/PositionCard.svelte';
  import JogTabs from './components/JogTabs.svelte';
  import { getAxisConfig, getAxisSettings } from '$lib/config/jog-config';
  import { jogService, type AxisName } from '$lib/services/jog.service';
  import { getRobotGroupKind } from '$lib/painters/axes';
  import type { WorldAxisName } from './types/jog-panel.types';
  import { controllerStatus } from '$lib/stores/controller/runtime/status.svelte';
  import { motionService } from '$lib/services/motion.service';
  import { config } from '$lib/stores/controller/config.svelte';
  import { isPositionTracking, startPositionTracking } from '$lib/stores/system/runtime.svelte';
  import { ui } from '$lib/stores/system/ui.svelte';
  import { toast } from 'svelte-sonner';
  import { Button } from '$lib/components/ui/button';
  import { AlertCircle, CheckCircle, Loader2, X } from '@lucide/svelte';
  import { logger } from '$lib/utils/logger';

  // Simple jog panel state - no position data stored here
  let jogState = $state({
    activeTab: 'axis' as 'world' | 'axis',
    stepSize: 'medium' as 'small' | 'medium' | 'large',
    isMoving: false,
    lastError: null as string | null,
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

  // Get servo status from controller status store (server status)
  const serverServoStatus = $derived(controllerStatus.axesServoStatus());
  const groupServoStatus = $derived(controllerStatus.groupServoStatus());

  // Sync servoControls with server status reactively
  // This ensures the UI reflects the actual server state and stays in sync
  // when the server status updates (via periodic polling)
  $effect(() => {
    const serverStatus = serverServoStatus;
    if (serverStatus && serverStatus.length > 0) {
      // Ensure array is the right size
      const numAxes = config.configuration()?.axes?.length || serverStatus.length;
      if (jogState.servoControls.individualAxes.length !== numAxes) {
        jogState.servoControls.individualAxes = new Array(numAxes).fill(false);
      }
      // Sync individual axes with server status
      serverStatus.forEach((enabled, index) => {
        if (index < jogState.servoControls.individualAxes.length) {
          jogState.servoControls.individualAxes[index] = enabled;
        }
      });
    }
    
    // Sync world group servo status
    jogState.servoControls.worldGroupEnabled = groupServoStatus ?? false;
  });

  // The jog panel needs live status to display positions and servo state.
  // Position tracking is owned by the system/runtime store; we only start it when
  // this panel is actually selected, not when it is merely mounted (the
  // sidebar keeps all panels mounted and toggles their CSS visibility,
  // so an onMount hook would fire whenever any sidebar panel is opened).
  // If position tracking is already on (e.g. the splash screen started it, or the
  // toolbar button flipped it) we skip the toast.
  $effect(() => {
    if (ui.activePanel() === 'jog' && !isPositionTracking.current) {
      toast.info('Position tracking turned on for live jog feedback', {
        description: 'Polling get_status_inst to update positions and servo state.'
      });
      startPositionTracking();
    }
  });

  /**
   * Handle individual axis servo toggle
   */
  async function handleAxisServoToggle(axisIndex: number, enabled: boolean) {
    jogState.servoControls.isOperating = true;
    try {
      const response = await motionService.axisServo(axisIndex, enabled);
      if (response.success) {
        logger.info(`Axis ${axisIndex} servo ${enabled ? 'enabled' : 'disabled'}`);
        // Optimistic update - will be synced from server via reactive effect
        jogState.servoControls.individualAxes[axisIndex] = enabled;
      } else {
        jogState.lastError = `Failed to ${enabled ? 'enable' : 'disable'} servo for axis ${axisIndex}`;
      }
    } catch (error) {
      jogState.lastError = `Error toggling servo for axis ${axisIndex}`;
      logger.error(`Error toggling servo for axis ${axisIndex}:`, error);
    } finally {
      jogState.servoControls.isOperating = false;
    }
  }


  async function handleMoveToPosition(position: { x: number; y: number; z: number; rz: number }) {
    if (jogState.isMoving) return;
    
    logger.info('Move to position requested:', position);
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
        logger.info('Successfully moved to position');
      } else {
        jogState.lastError = result.error || 'Failed to move to specified position';
      }
    } catch (error) {
      jogState.lastError = 'An error occurred while moving to position';
      logger.error('Move to position error:', error);
    } finally {
      jogState.isMoving = false;
    }
  }

  function handleTabChange(tab: 'world' | 'axis') {
    jogState.activeTab = tab;
    logger.debug('Tab changed to:', tab);
  }

  function handleStepSizeChange(stepSize: 'small' | 'medium' | 'large') {
    jogState.stepSize = stepSize;
    jogService.setStepSize(stepSize);
    logger.debug('Step size changed to:', stepSize);
  }

  async function handleAxisMove(axis: AxisName, value: number) {
    if (jogState.isMoving) return;
    
    logger.debug(`Axis move requested: ${axis} = ${value}`);
    jogState.isMoving = true;
    jogState.lastError = null;
    
    try {

        // Live mode - use real jog service
        jogService.queueAxisMovement(axis, value);
        
        // Position will be updated automatically via the position store reactive effect
        
        logger.debug(`Successfully queued jog ${axis}: ${value}`);
      
    } catch (error) {
      jogState.lastError = `An error occurred while jogging ${axis}`;
      logger.error('Jog move error:', error);
    } finally {
      jogState.isMoving = false;
    }
  }

  async function handleWorldMove(axis: WorldAxisName | string, value: number) {
    if (jogState.isMoving) return;
    
    logger.debug(`World move requested: ${axis} = ${value}`);
    jogState.isMoving = true;
    jogState.lastError = null;
    
    try {
      const group0 = config.configuration()?.groups?.[0];
      const robotKind = getRobotGroupKind(group0);
      const isSerialDH = robotKind === 'SerialDH';

      // Create movement array: 6 elements for SerialDH [x, y, z, rx, ry, rz], 4 for Delta [x, y, z, rz]
      const movement = isSerialDH ? [0, 0, 0, 0, 0, 0] : [0, 0, 0, 0];
      
      const axisMap: Record<string, number> = isSerialDH
        ? { 'x': 0, 'y': 1, 'z': 2, 'rx': 3, 'ry': 4, 'rz': 5 }
        : { 'x': 0, 'y': 1, 'z': 2, 'rz': 3 };
      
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
          logger.info(`Successfully moved ${axis} by ${value} in world coordinates`);
        } else {
          jogState.lastError = result.error || `Failed to move ${axis} in world coordinates`;
        }
      } else {
        jogState.lastError = `Unknown world axis: ${axis}`;
      }
      
    } catch (error) {
      jogState.lastError = `An error occurred while moving ${axis} in world coordinates`;
      logger.error('World move error:', error);
    } finally {
      jogState.isMoving = false;
    }
  }

  function handleErrorDismiss() {
    jogState.lastError = null;
  }

</script>
<div class="flex flex-col h-full w-full gap-2 p-2">
  <!-- Position Card - Top Section -->
  <PositionCard 
    position={worldPosition}
    isMoving={jogState.isMoving}
    onMoveTo={handleMoveToPosition}
  />
  
  <!-- Jog Controls - Bottom Section (flex-1 to take remaining space) -->
  <div class="flex-1">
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
    />
  </div>
  
</div>