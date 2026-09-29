<script lang="ts">
  import { onMount } from 'svelte';
  import type { Ethernet } from '$lib/types/controller.types';
  import { Button } from "$lib/components/ui/button";
  import { Label } from "$lib/components/ui/label";
  import { systemService } from '$lib/services/system.service';

    
  // import { json } from 'stream/consumers';
  // import { Edit } from '@lucide/svelte';

  // Props using Svelte 5 runes
  let {
    item,
    editMode = false,
    onSave,
    onCancel,
    onEdit
  } = $props<{
    item: Ethernet;
    editMode?: boolean;
    onSave: (data: Ethernet) => void;
    onCancel: () => void;
    onEdit: () => void;
  }>();

  // Local state for editing - using $state for reactivity
  let editingEthernet = $state<Ethernet | null>(null);
  let originalEthernet = $state<Ethernet | null>(null);
  
  // Interface list + loading state
  let interfaces = $state<string[]>([]);
  let loading = $state(false);

  // Track if we've initialized to prevent infinite loops
  let lastItemJson = $state<string>('');

  // Initialize editing state when item changes
  $effect(() => {
    if (!item) return;

    const currentItemJson = JSON.stringify(item);
    
    // Only initialize if item has actually changed
    if (currentItemJson === lastItemJson) {
      return;
    }

    lastItemJson = currentItemJson;

    // Create deep copies to avoid reference issues
    try {
      editingEthernet = JSON.parse(currentItemJson);
      originalEthernet = JSON.parse(currentItemJson);
    } catch (error) {
       console.error("Error initializing ethernet config:", error);
    }
  }); 

  // Check for changes 
  const hasChanges = $derived.by(() => {
    if (!editingEthernet || !originalEthernet) return false;
    try {
      return JSON.stringify(editingEthernet) !== JSON.stringify(originalEthernet);
    } catch (error) {
      console.error("Error comparing ethernet:", error);
      return false;
    }
  });

  // Reset function
  function resetEthernetConfig(): void {
    if (!originalEthernet) return;
    try {
      editingEthernet = JSON.parse(JSON.stringify(originalEthernet));
    } catch (error) {
      console.error("Error resetting:", error);
    }
  }

  // Save handler - delegates to parent via onSave prop
  function handleSave() {
    if (!editingEthernet) {
      console.error('No ethernet config to save');
      return;
    }

    onSave(editingEthernet);
  }

  // Handle cancel action 
  function handleCancel(): void {
    resetEthernetConfig();
    onCancel();
  }

  // Load interfaces on mount
  onMount(async () => {
   loading=true;
   console.log('Loading interfaces...')

  try {
      const response = await systemService.getInterfaceList();
      
      // Access the data property provided by your ServiceResponse wrapper
      if (response.success && response.data) {
        interfaces = response.data.interfaces || [];
      }
    } catch (e) {
      console.error("Error:", e);
    } finally {
      loading = false;
    }
  });

</script>

{#if editingEthernet}
  {@const ethernet = editingEthernet}
  <div class="space-y-4">
    <!-- Debug Info -->

    <!-- Interface Selection -->
    <div>
      <Label class="block text-sm font-medium mb-1">Interface</Label>
      {#if editMode}
        {#if loading}
          <div class="text-sm text-muted-foreground">Loading interfaces...</div>
        {:else if interfaces.length === 0}
          <div class="text-sm text-red-500">No interfaces found</div>
        {:else}
          <select
            class="w-full border rounded px-2 py-1"
            bind:value={ethernet.interface_name}
            onchange={() => {
              console.log('Interface changed to:', ethernet.interface_name);
            }}
          >
            <option value="" disabled>Select interface</option>
            {#each interfaces as iface}
              <option value={iface}>{iface}</option>
            {/each}
          </select>
        {/if}
      {:else}
        <div class="p-2 border rounded bg-muted">
          {ethernet.interface_name || 'Not set'}
        </div>
      {/if}
    </div>

    <!-- Prioritize User Space Driver Checkbox -->
    <div>
      <label class="flex items-center gap-2">
        <input
          type="checkbox"
          bind:checked={ethernet.prioritize_usr_space_eth_drv}
          disabled={!editMode}
          onchange={() => {
            console.log('Prioritize changed to:', ethernet.prioritize_usr_space_eth_drv);
          }}
        />
        <span>Prioritize User Space Ethernet Driver</span>
      </label>
    </div>

    <!-- Action Buttons -->
    <div class="flex justify-end gap-2 mt-4">
      {#if editMode}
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
          onclick={resetEthernetConfig}
        >
          Reset
        </Button>
      {:else}
        <Button
          size="sm"
          variant="default"
          onclick={onEdit}
        >
          Edit
        </Button>
      {/if}
    </div>
  </div>
{/if}