<script lang="ts">
  import * as Card from '$lib/components/ui/card';
  import { Tabs, TabsList, TabsTrigger, TabsContent } from '$lib/components/ui/tabs';
  import { ui } from '$lib/stores/system/ui.svelte';
  import WorldJogTab from './WorldJogTab.svelte';
  import AxisJogTab from './AxisJogTab.svelte';
  import type { JogTabsProps } from '../types/jog-panel.types';

  let { 
    activeTab, 
    stepSize, 
    axisSettings, 
    currentPosition,
    isMoving, 
    lastError,
    worldType,
    groups,
    selectedGroupIndex,
    groupAxisIndices,
    worldPosition,
    onMoveToPosition,
    servoControls,
    onTabChange, 
    onStepSizeChange, 
    onAxisMove,
    onWorldMove,
    onErrorDismiss,
    onAxisServoToggle
  }: JogTabsProps = $props();
</script>

<Card.Root class="w-full h-full py-0">
    <Tabs value={activeTab} onValueChange={(value) => onTabChange(value as 'world' | 'axis')} class="w-full h-full flex flex-col">

    {#if ui.isUndocked('jog') && ui.activePanel() !== 'jog'}
      <Card.Header class="pb-2">
        <Card.Title>
          <TabsList class="grid w-full grid-cols-2 mb-1">
            <TabsTrigger value="world" class="text-sm font-medium">
              <div class="flex items-center gap-2">
                <div class="w-2 h-2 rounded-full bg-blue-500"></div>
                World Jog
              </div>
            </TabsTrigger>
            <TabsTrigger value="axis" class="text-sm font-medium">
              <div class="flex items-center gap-2">
                <div class="w-2 h-2 rounded-full bg-green-500"></div>
                Axis Jog
              </div>
            </TabsTrigger>
          </TabsList>
        </Card.Title>
      </Card.Header>
    {/if}
  <Card.Content class="flex h-full min-h-0 flex-col p-1 pt-0.5">
      <div class="relative flex min-h-0 flex-1 flex-col">
        <TabsContent value="world" class="absolute inset-0 !h-auto min-h-0 mt-0 overflow-y-auto overflow-x-hidden touch-pan-y overscroll-y-contain [-webkit-overflow-scrolling:touch]">
          <WorldJogTab 
            {stepSize}
            {isMoving}
            {lastError}
            {worldType}
            {groups}
            {selectedGroupIndex}
            {worldPosition}
            onMoveTo={onMoveToPosition}
            {onStepSizeChange}
            {onAxisMove}
            {onWorldMove}
            {onErrorDismiss}
          />
        </TabsContent>

        <TabsContent value="axis" class="absolute inset-0 !h-auto min-h-0 mt-0 overflow-y-auto overflow-x-hidden touch-pan-y overscroll-y-contain [-webkit-overflow-scrolling:touch]">
          <AxisJogTab 
            {stepSize}
            {axisSettings}
            {currentPosition}
            {groupAxisIndices}
            {isMoving}
            {lastError}
            {servoControls}
            {onStepSizeChange}
            {onAxisMove}
            {onErrorDismiss}
            onAxisServoToggle={onAxisServoToggle}
          />
        </TabsContent>
      </div>
    </Card.Content>
</Tabs>
</Card.Root> 
