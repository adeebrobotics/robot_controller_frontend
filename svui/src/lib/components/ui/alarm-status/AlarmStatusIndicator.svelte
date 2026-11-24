<script lang="ts">
  import { Badge } from '$lib/components/ui/badge';
  import { Button } from '$lib/components/ui/button';
  import * as Popover from '$lib/components/ui/popover';
  import { AlertTriangle, CheckCircle, ChevronDown, BellOff } from '@lucide/svelte';
  import { controllerStatus } from '$lib/stores/controller/runtime/status.svelte';
  import { motionService } from '$lib/services/motion.service';
  import { getAlarmDescription, getAlarmSeverity } from '$lib/utils/alarm-formatter';
  
  // Reactive alarm data from the controller status store
  const currentStatus = $derived(controllerStatus.currentStatus());
  
  // Aggregate all alarms into a single array with source information
  const allAlarms = $derived.by(() => {
    const alarms: Array<{ source: string; codes: number[]; descriptions?: string[] }> = [];
    
    if (!currentStatus) return alarms;
    
    // Add axis alarms
    if (currentStatus.axes_status) {
      currentStatus.axes_status.forEach((axis, index) => {
        if (axis.alarms.length > 0) {
          alarms.push({
            source: `Axis ${index}`,
            codes: axis.alarms,
            descriptions: axis.alarm_descriptions
          });
        }
      });
    }
    
    // Add group alarms
    if (currentStatus.groups_status) {
      currentStatus.groups_status.forEach((group, index) => {
        if (group.alarms.length > 0) {
          alarms.push({
            source: `Group ${index}`,
            codes: group.alarms,
            descriptions: group.alarm_descriptions
          });
        }
      });
    }
    
    return alarms;
  });
  
  // Total alarm count
  const totalAlarmCount = $derived(
    allAlarms.reduce((total, alarm) => total + alarm.codes.length, 0)
  );
  
  // Whether system is healthy (no alarms)
  const isHealthy = $derived(totalAlarmCount === 0);
  
  // Enhanced alarm display with severity styling
  function getAlarmSeverityClass(code: number): string {
    const severity = getAlarmSeverity(code);
    switch (severity) {
      case 'critical': return 'text-red-700 bg-red-50 border-red-200';
      case 'warning': return 'text-orange-700 bg-orange-50 border-orange-200';
      default: return 'text-blue-700 bg-blue-50 border-blue-200';
    }
  }
  
  // Popover state
  let isOpen = $state(false);
  
  // Clear alarms state
  let isClearing = $state(false);
  
  // Handle clear alarms
  async function handleClearAlarms() {
    if (!confirm('Clear all alarms? This will reset all alarm states across axes and groups.')) {
      return;
    }
    
    isClearing = true;
    try {
      await motionService.clearAlarms();
      console.log('All alarms cleared successfully');
    } catch (error) {
      console.error('Failed to clear alarms:', error);
      alert('Failed to clear alarms. Please try again or contact support.');
    } finally {
      isClearing = false;
    }
  }
</script>

<Popover.Root bind:open={isOpen}>
  <Popover.Trigger 
    class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-8 px-3 gap-2 {isHealthy 
      ? 'text-green-600 hover:text-green-700 hover:bg-green-50' 
      : 'text-red-600 hover:text-red-700 hover:bg-red-50'}"
    aria-label={isHealthy ? 'System healthy' : `${totalAlarmCount} active alarms`}
  >
    {#if isHealthy}
      <CheckCircle class="h-4 w-4" />
      <span class="text-sm font-medium">Healthy</span>
    {:else}
      <AlertTriangle class="h-4 w-4" />
      <Badge 
        variant="destructive" 
        class="h-5 px-2 text-xs font-medium"
      >
        {totalAlarmCount}
      </Badge>
      <span class="text-sm font-medium">Alarms</span>
    {/if}
    <ChevronDown class="h-3 w-3 opacity-50" />
  </Popover.Trigger>
  
  <Popover.Content class="w-80 p-0" align="end">
    <div class="p-4">
      <div class="flex items-center gap-2 mb-3">
        {#if isHealthy}
          <CheckCircle class="h-5 w-5 text-green-600" />
          <h3 class="font-semibold text-green-700">System Status: Healthy</h3>
        {:else}
          <AlertTriangle class="h-5 w-5 text-red-600" />
          <h3 class="font-semibold text-red-700 flex-1">Active Alarms ({totalAlarmCount})</h3>
          <Button 
            onclick={handleClearAlarms} 
            variant="outline" 
            size="sm" 
            disabled={isClearing}
            class="h-7 px-2 text-xs"
          >
            <BellOff class="h-3.5 w-3.5 mr-1" />
            {isClearing ? 'Clearing...' : 'Clear All'}
          </Button>
        {/if}
      </div>
      
      {#if isHealthy}
        <p class="text-sm text-muted-foreground">
          All systems are operating normally. No alarms detected.
        </p>
      {:else}
        <div class="space-y-1 max-h-64 overflow-y-auto">
          {#each allAlarms as alarm}
            {#each alarm.codes as code, codeIndex}
              <div class="text-sm font-mono py-1">
                <span class="inline-block w-24">{alarm.source}</span>
                <span>{alarm.descriptions?.[codeIndex] && alarm.descriptions[codeIndex] !== 'Unknown alarm code'
                  ? alarm.descriptions[codeIndex]
                  : getAlarmDescription(code)}</span>
                <span class="text-muted-foreground ml-2">code: 0x{code.toString(16).toUpperCase()}</span>
              </div>
            {/each}
          {/each}
        </div>
        
        <div class="mt-3 pt-3 border-t border-gray-200">
          <p class="text-xs text-muted-foreground">
            Some alarms might require restarting the controller...
          </p>
        </div>
      {/if}
    </div>
  </Popover.Content>
</Popover.Root>
