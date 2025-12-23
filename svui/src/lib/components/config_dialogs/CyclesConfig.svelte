<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import type { Cycle as CycleConfig, Signal as SignalConfig } from "$lib/types/controller.types";
  
  $effect(() => {
    console.log("Active:", { isCnvToCntActive, isCntToCnvActive });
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
      
      // Ensure default values are set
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
      
      if (!newCycle.word_limits_type) {
        newCycle.word_limits_type = {};
        newOriginal.word_limits_type = {};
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
      // Deep copy to reset state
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
      editingCycle.word_limits_type = { 
        CnvToCnt: {} 
      };
    } else if (type === 'CntToCnv') {
      editingCycle.word_limits_type = { 
        CntToCnv: {}
      };
    }
    
    console.log('Cycle Type AFTER:', editingCycle.cycle_type);
    console.log('World Limits AFTER:', JSON.stringify(editingCycle.word_limits_type));
  }
</script>

  <div class="text-sm text-muted-foreground line-clamp-2">
    <span>
      Cycle Type: {cycle?.cycle_type || 'Unknown'} | 
      Limits: {isCnvToCntActive ? 'CnvToCnt' : isCntToCnvActive ? 'CntToCnv' : 'None'}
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
        <Label>Speed (%):</Label>
        <Input 
         type="number"
         bind:value={editingCycle.prcn}
         disabled={!editMode}
        />
      </div>
      <div class="grid gap-2">
        <Label>Conveyor Speed (mm/s):</Label>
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
    

     <div class="flex justify-between items-center border-t pt-4">
       {#if editMode}
         <Label class="text-sm">Cycle Type:</Label>
         <div class="flex gap-2">

      <!-- Button for CnvToCnt -->
      <button
        type="button"
        class={`px-3 py-2 border rounded-lg ${
          isCnvToCntActive  
            ? 'bg-black text-white' 
            : 'bg-white text-black hover:bg-gray-200'
        }`}
        onclick={() => switchCycleType('CnvToCnt')}
      >
        CnvToCnt
      </button>

      <button
        type="button"
        class={`px-3 py-2 border rounded-lg ${
          isCntToCnvActive  
            ? 'bg-black text-white' 
            : 'bg-white text-black hover:bg-gray-200'
            }`}
        onclick={() => switchCycleType('CntToCnv')}
      >
        CnttoCnv
      </button>
    </div>
  {:else}
    <div class="text-sm text-muted-foreground">
      {isCnvToCntActive ? 'CnvToCnt' : isCntToCnvActive ? 'CntToCnv' : 'None'}
    </div>
  {/if}
</div>

  <!-- Start Signal -->
<div class="grid gap-4 border-t pt-4">
  <h4 class="font-medium">Start Signal (Digital Input)</h4>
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
    <h4 class="font-medium">Done Signal (Digital Output)</h4>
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