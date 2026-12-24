<script lang="ts">
  import JogTabs from './components/JogTabs.svelte';
  import { getAxisConfig, getAxisSettings } from '$lib/config/jog-config';
  import { jogService, type AxisName } from '$lib/services/jog.service';
  import { getGroupWorldType } from '$lib/painters/axes';
  import type { WorldAxisName } from './types/jog-panel.types';
  import { controllerStatus } from '$lib/stores/controller/runtime/status.svelte';
  import { motionService } from '$lib/services/motion.service';
  import { config } from '$lib/stores/controller/config.svelte';
  import { isPositionTracking } from '$lib/stores/system/runtime.svelte';
  import { ui } from '$lib/stores/system/ui.svelte';
  import { toast } from 'svelte-sonner';
  import { Button } from '$lib/components/ui/button';
  import { AlertCircle, CheckCircle, Loader2, X } from '@lucide/svelte';
  import { logger } from '$lib/utils/logger';
  import { syslog } from '$lib/services/syslog.service';
import { degreesToRadians, radiansToDegrees, toExternalWorldPosition } from '$lib/robo_models/interfaces/position-units';

  function logJogError(description: string, error?: unknown) {
    const detail = error instanceof Error ? error.message : error == null ? '' : String(error);
    syslog.log('error', detail ? `${description}: ${detail}` : description, 'ui');
  }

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

  // Keep jogging and feedback bound to the currently selected configured group.
  const selectedGroupIndex = $derived(controllerStatus.selectedGroupIndex());
  const groups = $derived(config.configuration()?.groups ?? []);
  const selectedGroup = $derived(groups[selectedGroupIndex]);
  const currentWorldType = $derived(getGroupWorldType(selectedGroup));

  // Get current position from controller status store
  const storePosition = $derived(controllerStatus.currentPosition());

  // Extract world position for PositionCard according to world_type
  const worldPosition = $derived.by(() => {
    const rawPos = storePosition?.worldPos ?? [0, 0, 0, 0, 0, 0];
    if (currentWorldType === 'XYZ') {
      return {
        x: rawPos[0] ?? 0,
        y: rawPos[1] ?? 0,
        z: rawPos[2] ?? 0
      };
    } else if (currentWorldType === 'XYZRz') {
      return {
        x: rawPos[0] ?? 0,
        y: rawPos[1] ?? 0,
        z: rawPos[2] ?? 0,
        rz: radiansToDegrees(rawPos[5] ?? 0)
      };
    } else { // XYZRxyz
      return {
        x: rawPos[0] ?? 0,
        y: rawPos[1] ?? 0,
        z: rawPos[2] ?? 0,
        rx: radiansToDegrees(rawPos[3] ?? 0),
        ry: radiansToDegrees(rawPos[4] ?? 0),
        rz: radiansToDegrees(rawPos[5] ?? 0)
      };
    }
  });

  // Axis Jog shows one row for every configured controller axis. Group joint
  // vectors can omit independent axes such as a Delta conveyor, so use the
  // controller's per-axis status vector (curr_pos is already in UI units:
  // degrees for rotary axes and mm for linear axes).
  const axisPositions = $derived(
    controllerStatus.currentStatus()?.axes_status?.map((axis) => axis.curr_pos) ?? []
  );

  // Generate axis settings - dynamic based on actual number of axes
  const dynamicAxisSettings = $derived(getAxisSettings(axisPositions));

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

  // Opening the jog panel must not start persistent position tracking. Keep the
  // warning so users know live feedback is unavailable until they enable it.
  $effect(() => {
    if (ui.activePanel() === 'jog' && !isPositionTracking.current) {
      toast.warning('Position tracking is disabled', {
        description: 'Enable Track Position in the 3D view toolbar for live jog feedback.'
      });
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
        // Keep the displayed state server-driven. The status poll will update
        // the toggle only after the controller reports the servo's actual state.
      } else {
        logJogError(`Failed to ${enabled ? 'enable' : 'disable'} servo for axis ${axisIndex}`, response.error);
      }
    } catch (error) {
      logJogError(`Error toggling servo for axis ${axisIndex}`, error);
    } finally {
      jogState.servoControls.isOperating = false;
    }
  }


  async function handleMoveToPosition(position: Record<string, number>) {
    if (jogState.isMoving) return;
    
    logger.info('Move to position requested:', position);
    jogState.isMoving = true;
    jogState.lastError = null;
    
    try {
      const canonicalPosition = {
        worldPos: [position.x ?? 0, position.y ?? 0, position.z ?? 0,
          degreesToRadians(position.rx ?? 0), degreesToRadians(position.ry ?? 0), degreesToRadians(position.rz ?? 0)] as [number, number, number, number, number, number],
        jointAngles: [], timestamp: Date.now()
      };
      const targetPosition = toExternalWorldPosition(canonicalPosition, currentWorldType);

      // Use backend API to move to world position
      const result = await motionService.groupMoveToPosition(
        selectedGroupIndex,
        targetPosition, // World coordinates array
        'World',        // World coordinate system
        8               // Precision (default value from config)
      );
      
      if (result.success) {
        logger.info('Successfully moved to position');
      } else {
        logJogError(`Failed to move group ${selectedGroupIndex} to position ${targetPosition.join(', ')}`, result.error);
      }
    } catch (error) {
      logJogError(`Error moving group ${selectedGroupIndex} to specified position`, error);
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
    logger.debug(`Axis move requested: ${axis} = ${value}`);
    jogState.lastError = null;
    try {
      // Queue every click; the jog service sends these moves sequentially.
      jogService.queueAxisMovement(axis, value);
      logger.debug(`Successfully queued jog ${axis}: ${value}`);
    } catch (error) {
      logJogError(`Error jogging axis ${axis}`, error);
    }
  }

  async function handleWorldMove(axis: WorldAxisName | string, value: number) {
    if (jogState.isMoving) return;
    
    logger.debug(`World move requested: ${axis} = ${value}`);
    jogState.isMoving = true;
    jogState.lastError = null;
    
    try {
      const movement = [0, 0, 0, 0, 0, 0];
      const axisMap: Record<string, number> = { x: 0, y: 1, z: 2, rx: 3, ry: 4, rz: 5 };
      const supportedAxes = currentWorldType === 'XYZ'
        ? ['x', 'y', 'z']
        : currentWorldType === 'XYZRz'
          ? ['x', 'y', 'z', 'rz']
          : ['x', 'y', 'z', 'rx', 'ry', 'rz'];
      if (!supportedAxes.includes(axis.toLowerCase())) {
        logJogError(`Cannot move ${axis}: unsupported for world type ${currentWorldType}`);
        return;
      }
      
      const axisIndex = axisMap[axis.toLowerCase()];
      if (axisIndex !== undefined) {
        movement[axisIndex] = ['rx', 'ry', 'rz'].includes(axis) ? degreesToRadians(value) : value;
        const canonicalRelative = {
          worldPos: [movement[0] ?? 0, movement[1] ?? 0, movement[2] ?? 0,
            movement[3] ?? 0, movement[4] ?? 0, movement[5] ?? 0] as [number, number, number, number, number, number],
          jointAngles: [], timestamp: Date.now()
        };
        const externalMovement = toExternalWorldPosition(canonicalRelative, currentWorldType);
        
        // Use group relative movement for world coordinates
        const result = await motionService.groupMoveRelative(
          selectedGroupIndex,
          externalMovement, // world_type-shaped position in backend degree units
          'World',     // World coordinate system
          8            // Precision (default value from config)
        );
        
        if (result.success) {
          logger.info(`Successfully moved ${axis} by ${value} in world coordinates`);
        } else {
          logJogError(`Failed to move ${axis} in world coordinates`, result.error);
        }
      } else {
        logJogError(`Cannot move ${axis}: unsupported for world type ${currentWorldType}`);
      }
      
    } catch (error) {
      logJogError(`Error moving ${axis} in world coordinates`, error);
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
  <!-- Jog Controls - Bottom Section (flex-1 to take remaining space) -->
  <div class="flex-1">
    <JogTabs 
      activeTab={jogState.activeTab}
      stepSize={jogState.stepSize}
      axisSettings={dynamicAxisSettings}
      currentPosition={axisPositions}
      isMoving={jogState.isMoving}
      lastError={jogState.lastError}
      worldType={currentWorldType}
      groups={groups}
      selectedGroupIndex={selectedGroupIndex}
      groupAxisIndices={dynamicAxisSettings.map((_, index) => index)}
      worldPosition={worldPosition}
      onMoveToPosition={handleMoveToPosition}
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
