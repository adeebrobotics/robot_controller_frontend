<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import type { Cycle } from "$lib/types/controller/cycle.svelte";
  
  $effect(() => {
    console.log("Active:", { isConveyorActive, isContainerActive, isCnvToCntActive, isCntToCnvActive });
  });
  
  // Props using Svelte 5 runes
  let {
    item,
    editMode = false,
    onSave,
    onCancel,
    onEdit
  } = $props<{
    item: CycleConfig;
    editMode?: boolean;
    onSave: (data: CycleConfig) => void;
    onCancel: () => void;
    onEdit: () => void;
  }>();
  
  // Local state for editing - using $state for reactivity
  let editingCycle = $state<CycleConfig | null>(null);
  let originalCycle = $state<CycleConfig | null>(null);
  let cycle = $derived(editingCycle || item);
  
  const isConveyorActive = $derived(
    editingCycle?.world_limits_type && 'Conveyor' in editingCycle.world_limits_type
  );
  
  const isContainerActive = $derived(
    editingCycle?.world_limits_type && 'Container' in editingCycle.world_limits_type
  );
  
 
  const isCnvToCntActive = $derived(
    editingCycle?.cycle_type === 'CnvToCnt'
  );

  const isCntToCnvActive = $derived(
    editingCycle?.cycle_type === 'CntToCnv'
  );
  
  const defaultSignal: SignalConfig = { axs_idx: 0, bit_off: 0, delay: 0.0 };
  
  // Initialize editing state when item changes
  $effect(() => {
    console.log('Current editMode state:', editMode);
    if (!item) return;
    
    try {
      // Deep copy
      let newCycle = JSON.parse(JSON.stringify(item)) as CycleConfig;
      let newOriginal = JSON.parse(JSON.stringify(item)) as CycleConfig;
      
      if (!newCycle.cycle_type) {
        newCycle.cycle_type = 'CnvToCnt';
      }
      if (!newOriginal.cycle_type) {
        newOriginal.cycle_type = 'CnvToCnt';
      }
      
      newCycle.start_signal = { ...defaultSignal, ...newCycle.start_signal };
      newCycle.done_signal = { ...defaultSignal, ...newCycle.done_signal };
      newOriginal.start_signal = { ...defaultSignal, ...newOriginal.start_signal };
      newOriginal.done_signal = { ...defaultSignal, ...newOriginal.done_signal };
      
      if (!newCycle.world_limits_type) {
        newCycle.world_limits_type = {};
        newOriginal.world_limits_type = {};
      }
      
      editingCycle = newCycle;
      originalCycle = newOriginal;
    } catch (error) {
      console.error("Error initializing cycle:", error);
    }
  });
  
  // Check if there are unsaved changes
  const hasChanges = $derived(() => {
    if (!editingCycle || !originalCycle) return false;
    
    try {
      return JSON.stringify(editingCycle) !== JSON.stringify(originalCycle);
    } catch (error) {
      console.error("Error comparing cycles:", error);
      return false;
    }
  });
 
  // Reset to original values
  function resetCycleConfig(): void {
    if (!originalCycle) return;
    
    try { 
      editingCycle = JSON.parse(JSON.stringify(originalCycle));
    } catch (error) {
      console.error("Error resetting cycle config:", error);
    }
  }
  
  // Handle save action
  function handleSave(): void {
    if (editingCycle) {
      onSave(editingCycle);
    }
  }
 
  // Handle cancel action
  function handleCancel(): void {
    resetCycleConfig();
    onCancel();
  }
  
  function handleAlertDialogChange(open: boolean): void {
    alertDialogOpen = open;
  }
  
  // Helper function to determine if a cycle has Conveyor limits
  function hasConveyorLimits(cycle: any | null): boolean {
    return cycle?.world_limits_type && 'Conveyor' in cycle.world_limits_type;
  }
  
  // Helper function to determine if a cycle has Container limits
  function hasContainerLimits(cycle: any | null): boolean {
    return cycle?.world_limits_type && 'Container' in cycle.world_limits_type;
  }
  
  // Function to switch the world limits type  
  function switchWorldLimitsType(type: 'Conveyor' | 'Container'): void {
    console.log('--- Switch Limits Clicked --- Type:', type);
    if (!editingCycle) {
      console.error('Editing cycle is null. Cannot switch limits.');
      return;
    }
    console.log('Limits BEFORE:', JSON.stringify(editingCycle.world_limits_type));
    if (type === 'Conveyor') {
      editingCycle.world_limits_type = {
        Conveyor: {}
      };
    } else if (type === 'Container') {
      editingCycle.world_limits_type = {
        Container: {}
      };
    }
    console.log('Limits AFTER:', JSON.stringify(editingCycle.world_limits_type));
  }

  // Function to switch between cycle types - New function plus
  function switchCycleType(type: 'CnvToCnt' | 'CntToCnv'): void {
    console.log('--- Switch Cycle Type Clicked --- Type:', type);
    if (!editingCycle) {
      console.error('Editing cycle is null. Cannot switch cycle type.');
      return;
    }
    
    console.log('Cycle Type BEFORE:', editingCycle.cycle_type);
    editingCycle.cycle_type = type;
    
    
    // world_limits_type
    if (type === 'CnvToCnt') {
      editingCycle.world_limits_type = { 
        Conveyor: {}
      };
    } else if (type === 'CntToCnv') {
      editingCycle.world_limits_type = { 
        Container: {}
      };
    }
    
    console.log('Cycle Type AFTER:', editingCycle.cycle_type);
    console.log('World Limits AFTER:', JSON.stringify(editingCycle.world_limits_type));
  }

</script>

  <div class="text-sm text-muted-foreground line-clamp-2">
    <span>
      Cycle Type: {cycle?.cycle_type || 'Unknown'} | 
      Limits: {isCnvToCntActive ? 'Conveyor' : isCntToCnvActive ? 'Container' : 'None'}
      {#if hasConveyorLimits(cycle) && cycle.world_limits_type && 'Conveyor' in cycle.world_limits_type}
      {/if}
    </span>
  </div>

<div class="grid gap-4 py-4">
  <!-- Header with title and dimensions -->
  <div class="flex justify-between items-center">
    <div class="flex items-center gap-2">
      <h3 class="text-lg font-medium">
        {item?.name}
      </h3>
      <p class="text-sm text-muted-foreground">
        Cycle {editingCycle?.grp_idx ?? 0}, Conveyor. {editingCycle?.cnv_idx ?? 0}
      </p>
    </div>

    <!-- Action buttons -->
    <div class="flex gap-2">
      {#if editMode}
       <!-- Save/Cancel/Reset buttons in edit mode -->
        <Button 
         size="sm"
         variant="default"
         disabled={!hasChanges}
         onclick={handleSave}
        >
         Save
        </Button>
        <Button
         size="sm"
         variant="outline"
         onclick={handleCancel}
        >
         Cancel
       </Button>
        <Button
         size="sm"
         variant="outline"
         onclick={resetCycleConfig}
        >
         Reset
        </Button>
      {:else}
         <!-- Edit buttons in view mode -->
         <Button
          size="sm"
          variant="outline"
          onclick={onEdit}
         >
          Edit
         </Button>
        {/if}
       </div>
      </div>

  {#if editingCycle}
    <div class="grid gap-6">
      <!-- Cycle Index -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <Label>Cycle Index:</Label>
          <Input 
            type="number"
            bind:value={editingCycle.grp_idx}
            disabled={!editMode}
          />
        </div>
        <div>
          <!-- Conveyor Index -->
          <Label>Conveyor Index:</Label>
          <Input type="number" bind:value={editingCycle.cnv_idx} disabled={!editMode}/>
        </div>
        <div>
          <!-- Container Index -->
          <Label>Container Index:</Label>
          <Input 
           type="number"
           bind:value={editingCycle.cnt_idx}
           disabled={!editMode}
          />
        </div>
        <div>
          <Label>Part Index:</Label>
          <Input 
           type="number"
           bind:value={editingCycle.prt_idx}
           disabled={!editMode}
          />
        </div>
      </div>

      <!-- Parameters -->
      <div class="grid gap-2">
        <Label>Precision (prcn):</Label>
        <Input 
         type="number"
         bind:value={editingCycle.prcn}
         disabled={!editMode}
        />
      </div>
      <div class="grid gap-2">
        <Label>Conveyor Speed (cnv_spd):</Label>
        <Input
         type="number"
         bind:value={editingCycle.cnv_spd}
         disabled={!editMode}
        />
      </div>
      <div class="grid gap-2">
        <Label>Pickup Timeout (s):</Label>
        <Input 
         type="number"
         bind:value={editingCycle.cnv_pickup_timeout}
         disabled={!editMode}
        />
      </div>
      <div class="grid gap-2">
        <Label>Cycle Type:</Label>
        <div class="text-sm p-2 bg-gray-100 rounded">
          {editingCycle?.cycle_type || 'Not Set'}
        </div>
       </div>

     <div class="flex justify-between items-center">
       <h3 class="text-lg font-medium">Workspace Limits</h3>

  {#if editMode}
    <Label>Cycle Type:</Label>
    <div class="flex gap-2">

      <button
        type="button"
        class={`px-3 py-2 border rounded-lg ${
          isConveyorActive 
            ? 'bg-black text-white' 
            : 'bg-white text-black hover:bg-gray-200'
        }`}
        onclick={() => switchWorldLimitsType('Conveyor')}
      >
        CnvToCnt
      </button>

      <button
        type="button"
        class={`px-3 py-2 border rounded-lg ${
          isContainerActive 
            ? 'bg-black text-white' 
            : 'bg-white text-black hover:bg-gray-200'
            }`}
        onclick={() => switchWorldLimitsType('Container')}
      >
        CnttoCnv
      </button>
    </div>
  {:else}
    <div class="text-sm text-muted-foreground">
      {hasConveyorLimits(editingCycle) ? 'Conveyor' : hasContainerLimits(editingCycle) ? 'Container' : 'None'}
    </div>
  {/if}
</div>

  <!-- Start Signal -->
<div class="grid gap-4 border-t pt-4">
  <h4 class="font-medium">Start Signal</h4>
  <div class="grid grid-cols-3 gap-4">
    <div>
      <Label>Axis Index:</Label>
      <Input 
        type="number"
        bind:value={editingCycle.start_signal.axs_idx}
        disabled={!editMode}
       />
    </div>
    <div>
      <Label>Bit Offset:</Label>
       <Input 
        type="number" 
       bind:value={editingCycle.start_signal.bit_off}
       disabled={!editMode}
       />
     </div>
     <div>
       <Label>Delay (s):</Label>
       <Input 
        type="number"
        bind:value={editingCycle.start_signal.delay} 
        disabled={!editMode}
       /> </div>
  </div>
</div>

   <!-- Done Signal -->
   <div class="grid gap-4 border-t pt-4">
    <h4 class="font-medium">Done Signal</h4>
   <div class="grid grid-cols-3 gap-4">
     <div>
       <Label>Axis Index:</Label>
       <Input 
         type="number" 
         bind:value={editingCycle.done_signal.axs_idx} 
         disabled={!editMode}
       />
     </div>
     <div>
       <Label>Bit Offset:</Label>
       <Input 
         type="number" 
         bind:value={editingCycle.done_signal.bit_off} 
         disabled={!editMode}
       />
     </div>
     <div>
       <Label>Delay (s):</Label>
       <Input 
         type="number" 
         bind:value={editingCycle.done_signal.delay} 
         disabled={!editMode}
       />
     </div>
   </div>
 </div>
 </div> 
 {/if}
</div>