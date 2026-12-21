<script lang="ts">
  import * as Card from '$lib/components/ui/card';
  import { Tabs, TabsList, TabsTrigger, TabsContent } from '$lib/components/ui/tabs';
  import WorldJogTab from './WorldJogTab.svelte';
  import AxisJogTab from './AxisJogTab.svelte';
  import type { JogTabsProps } from '../types/jog-panel.types';
  import { controllerStatus } from '$lib/stores/controller/runtime/status.svelte';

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

<Card.Root class="w-full h-full">
    <Tabs value={activeTab} onValueChange={(value) => onTabChange(value as 'world' | 'axis')} class="w-full h-full flex flex-col">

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
              {#if groups.length > 1}
                <div class="mt-2 flex flex-wrap gap-2" aria-label="Select robot group">
                  {#each groups as group, index}
                    <button type="button" aria-pressed={selectedGroupIndex === index}
                      class="rounded-md border px-3 py-1 text-xs transition-colors {selectedGroupIndex === index ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:bg-muted'}"
                      onclick={() => controllerStatus.setSelectedGroupIndex(index)}>
                      Group {index + 1} · {group.model_name ?? 'Robot'}
                    </button>
                  {/each}
                </div>
              {/if}
        </Card.Title>
    </Card.Header>
  <Card.Content class="p-2 pt-0 h-full">
      <div class="flex-1 min-h-0">
        <TabsContent value="world" class="h-full mt-0">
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

        <TabsContent value="axis" class="h-full mt-0">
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
