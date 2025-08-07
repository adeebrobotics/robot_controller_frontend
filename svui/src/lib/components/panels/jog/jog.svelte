<script lang="ts">
  import PositionCard from './components/PositionCard.svelte';
  import ActionCard from './components/ActionCard.svelte';
  import JogTabs from './components/JogTabs.svelte';
  import DevModeToggle from './components/DevModeToggle.svelte';
  import { INITIAL_STATE } from './types/mock-data';
  import { mockJogService } from './services/mock-jog.service';
  import type { JogPanelState } from './types/jog-panel.types';
  import { onMount, onDestroy } from 'svelte';

  // Component state using Svelte 5 runes
  let jogState = $state<JogPanelState>({ ...INITIAL_STATE });

  // Position update interval
  let positionUpdateInterval: number | null = null;

  onMount(() => {
    // Start periodic position updates
    startPositionUpdates();
    
    return () => {
      if (positionUpdateInterval) {
        clearInterval(positionUpdateInterval);
      }
    };
  });

  function startPositionUpdates() {
    positionUpdateInterval = setInterval(async () => {
      if (!jogState.isMoving) {
        const position = await mockJogService.getCurrentPosition();
        jogState.currentPosition = position;
      }
    }, 1000) as unknown as number;
  }

  async function handleZeroPosition() {
    if (jogState.isMoving) return;
    
    console.log('Zero position requested');
    jogState.isMoving = true;
    jogState.lastError = null;
    
    try {
      const result = await mockJogService.moveToZero();
      
      if (result.success) {
        jogState.currentPosition = result.position;
        console.log('Successfully moved to zero:', result.position);
      } else {
        jogState.lastError = result.error || 'Failed to move to zero position';
      }
    } catch (error) {
      jogState.lastError = 'An error occurred while moving to zero';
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
      const result = await mockJogService.moveToPosition(position);
      
      if (result.success) {
        jogState.currentPosition = result.position;
        console.log('Successfully moved to position:', result.position);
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
      const result = await mockJogService.jogMove(axis, value);
      
      if (result.success) {
        jogState.currentPosition = result.newPosition;
        console.log(`Successfully jogged ${axis}:`, result.newPosition);
      } else {
        jogState.lastError = result.error || `Failed to jog ${axis}`;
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

</script>
<div class="flex flex-col h-full w-full gap-2 p-2">
  <!-- Development Mode Toggle -->
  <DevModeToggle />
  
  <!-- Position Card - Top Section -->
  <PositionCard 
    position={jogState.currentPosition}
    isMoving={jogState.isMoving}
  />
  
  <!-- Jog Controls - Bottom Section (flex-1 to take remaining space) -->
  <div class="flex-1 min-h-0">
    <JogTabs 
      activeTab={jogState.activeTab}
      stepSize={jogState.stepSize}
      axisSettings={jogState.axisSettings}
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
    onMoveTo={handleMoveToPosition}
  />
  
</div>