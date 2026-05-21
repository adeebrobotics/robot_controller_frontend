<script lang="ts">
  // TODO: assume selectedId always corrospond to an existing item, and we can simplify the code?

  import { DEBUG } from '$lib/config/debug';
  import { logger } from '$lib/utils/logger';
  import * as Dialog from "$lib/components/ui/dialog";
  import ConfigList from '$lib/components/config_dialogs/shared/ConfigList.svelte';
  import ConfirmDialog from '$lib/components/config_dialogs/shared/ConfirmDialog.svelte';
  import AxesConfig from '$lib/components/config_dialogs/AxesConfig.svelte';
  import CamerasConfig from '$lib/components/config_dialogs/CamerasConfig.svelte';
  import EthernetConfig from '$lib/components/config_dialogs/EthernetConfig.svelte';
  import EthercatConfig from '$lib/components/config_dialogs/EthercatConfig.svelte';
  import GroupsConfig from '$lib/components/config_dialogs/GroupsConfig.svelte';
  import ConveyorsConfig from '$lib/components/config_dialogs/ConveyorsConfig.svelte';
  import ContainersConfig from '$lib/components/config_dialogs/ContainersConfig.svelte';
  import PartsConfig from '$lib/components/config_dialogs/PartsConfig.svelte';
  import CyclesConfig from '$lib/components/config_dialogs/CyclesConfig.svelte';
  import { any } from 'three/tsl';

  // Import other specialized config dialogs as needed
  // Props
  let { 
    store,
    itemType,
    returnToParent,
    createNewItem,  // Required prop for item creation
    // Dialog props
    open = $bindable(false),
    title = "",
    description = "",
    widthClass = "sm:max-w-4xl"
  } = $props<{
    item?: any;  // Generic item prop for detail/edit views - can be typed more specifically if needed
    store: any;
    itemType: string;
    returnToParent?: () => void;
    createNewItem: (type: string) => any;  // Function to create new items
    // Dialog prop types
    open?: boolean;
    title?: string;
    description?: string;
    widthClass?: string;
  }>();

  // Track open state changes and load data when dialog opens
  $effect(() => {
    if (DEBUG) console.log(`[ConfigManager] open flag changed: ${open}`);
    if (open) {
      // Only load data when dialog is opened
      if (DEBUG) console.log(`[ConfigManager] Dialog opened, loading data for ${itemType}`);
      loadConfigData();
    }
  });
  
  // State for view management
  let view = $state<'list' | 'detail' | 'edit'>('list');
  let selectedId = $state<string | number | null>(null);
  let originalId = $state<string | number | null>(null); // Track original IDX for camera IDX changes
  let selectedItem = $state<any | null>(null);
  let pendingAction = $state<(() => void) | null>(null);
  let confirmDialogOpen = $state(false);
  
  let items = $state([]);

 // Find item by ID or IDX
function findItemById(idx: string | number | null) {
  if (idx === null) return null;
  const itemsArray = Array.isArray(items) ? items : [];
  
  // For cameras: search by 'id' field
  if (itemType === 'camera') {
    return itemsArray.find((item: any) => item.idx === idx) || null;
  }
  
  // For other types: search by 'idx' field
  if (itemsArray.length > 0 && typeof itemsArray[0] === 'object' && 'idx' in itemsArray[0]) {
    return itemsArray.find((item: any) => item.idx === idx) || null;
  }
  
  // Fallback: numeric index lookup
  if (typeof idx === 'number') return itemsArray[idx] ?? null;
  return null;
}
  
  
  // View handlers
  function showList() {
    view = 'list';
    selectedId = null;
    originalId = null;
    selectedItem = null;
  }
  
  function showDetail(idx: number | string) {
    if (DEBUG) console.log("Showing detail for IDX:", idx);  
    selectedId = idx;
    originalId = idx; // Track original IDX
    selectedItem = findItemById(idx);
    view = 'detail';
  }
  
  function showEdit(idx: number | string | null = selectedId) {
    if (idx !== null) {
      selectedId = idx;
      originalId = idx; // Track original IDX when entering edit mode
      selectedItem = findItemById(idx);
      view = 'edit';
    }
  }
  
  // CRUD operations
  function handleAdd() {
    // Create new item using the provided function
    const newItem = createNewItem(itemType);
    
    // 1. Determine the new index based on current items
    const newIdx = items.length;
    newItem.idx = newIdx;
    let addResult: any = false;
    // Add to store and get the new IDX
    let newId;
    // if (itemType === 'group') {
    //   newId = store.addGroup(newItem);
    //   items = store.getGroups();
    //   } else {
    // }
    switch (itemType) {
      case 'axis': 
        newId = store.addAxis(newItem); 
        break;
      case 'part': 
        newId = store.addPart(newItem); 
        break;
      case 'camera':
        // FIX: Pass current count so createNewCamera uses sequential ID
        const cameraCount = store.getCameras?.()?.length ?? 0;
        const newCamera = store.createNewCamera(cameraCount); // ← pass count
        addResult = store.addCamera(newCamera);
        break;
      case 'conveyor':
        newId = store.addConveyor(newItem);
        break;
      case 'container':
        newId = store.addContainer(newItem);
        break;
      case 'cycle':
        newId = store.addCycle(newItem);
        break;
      case 'group':
        newId = store.addGroup(newItem);
        break;
    }
      if (addResult === false) {
    console.error(`Failed to add ${itemType}`);
    return;
  }

    // 2. Refresh the local 'items' array so the list isn't empty
    loadConfigData();
    // 3. Use the ID returned by the store, or our calculated one
    showEdit(newId !== undefined ? newId : newIdx); // Fallback to last item if newId is not returned
  }
  
  // Handle save operation
  function handleSave(data: any) {
    // Update store with consistent parameter signatures
    if (DEBUG) console.log("Saving item:", {...data}, "Original IDX:", originalId, "New IDX:", data.idx);
    
    // For cameras, allow IDX changes by passing originalId
    if (itemType === 'camera') {
      // Pass originalId as string if it changed
      const origId = (originalId !== data.idx) ? String(originalId) : undefined;
      store.updateCamera(data, origId);
    } else {
      // Perform IDX check only for these types - for cameras, the store method will handle IDX changes
      if (selectedId !== null && selectedId !== data.idx) {
        console.error("Selected IDX does not match item IDX, aborting save");
        return; // SAVE ABORTED due to IDX mismatch - this should not happen if the UI is consistent
      }

    // Update the item in the store based on its type
    switch (itemType) {
        case 'axis': store.updateAxis(data); break;
        case 'part': store.updatePart(data); break;
        case 'conveyor': store.updateConveyor(data); break;
        case 'container': store.updateContainer(data); break;
        case 'cycle': store.updateCycle(data); break;
        case 'group': store.updateGroup(data); break;
        case 'ethercat': store.updateEthercatConfig(data); break;
        case 'ethernet': store.updateEthernetConfig(data); break; 
      }
    }

  // THE FIX: Refresh the list to catch the updated values
  loadConfigData();
  // For cameras use id, for others use idx
  selectedId = itemType === 'camera' ? data.id : data.idx;
  view = 'detail';
}
  
  // Handle cancel operation
  function handleCancel() {
    if (view === 'edit') {
      if(selectedId !== null){
        showDetail(selectedId);
      }
    } else {
      showList();
    }
  }
  
  // Handle remove operation
  function handleRemove(data: { idx: string | number, item: any }) {
    pendingAction = () => {
     if (itemType === 'cycle') {
       if (typeof store.removeCycle === 'function') {
         store.removeCycle(data.idx);
      } 
      
  } else {
      const storeMethod = `removeLast${itemType.charAt(0).toUpperCase() + itemType.slice(1)}`;
      if (typeof store[storeMethod] === 'function') {
        store[storeMethod](data.idx);
      }
    }
    loadConfigData();
    showList();
    confirmDialogOpen = false;
  };
    confirmDialogOpen = true;
}

  function confirmRemove() {
    pendingAction?.();
    pendingAction = null;
    confirmDialogOpen = false;
  }
  
  // Simple item content renderer for the list view
  function getItemContent(item: any) {
  const label = itemType.charAt(0).toUpperCase() + itemType.slice(1);
    return `${label} ${item.idx ?? ''}`;
    // return `${itemType} ${item.idx}`;
  }

  // Load configuration data based on the current itemType
  function loadConfigData() {
    if (DEBUG) console.log(`Loading config data for itemType: ${itemType}`); 
    // Reset view state first
    if (itemType !== 'ethercat' && itemType !== 'ethernet') { 
      view = 'list';
      selectedId = null;
      selectedItem = null;
    }
    
    // Then load the appropriate data
    switch (itemType) {
      case 'axis': 
        items = store.getAxes?.() || []; 
        break;
      case 'part': 
        items = store.getParts?.() || []; 
        break;
      case 'camera': 
        items = store.getCameras?.() || []; 
        break;
      case 'conveyor': 
        items = store.getConveyors?.() || []; 
        break;
      case 'container': 
        items = store.getContainers?.() || []; 
        break;
      case 'cycle': 
        items = store.getCycles?.() || [];
        break;
      case 'group': 
        items = store.getGroups?.() || []; 
        break;
      case 'ethercat': 
        // For ethercat, we'll use a single item approach
        const ethercatConfig = store.getEthercatConfig?.();
        // call the config dialog with the config
        selectedId = 'ethercat';
        selectedItem = ethercatConfig;
        view = 'detail';
        break;
      case 'ethernet':
      // For ethernet, same approach as ethercat
      const ethernetConfig = store.getEthernetConfig?.();
      selectedId = 'ethernet';
      selectedItem = ethernetConfig;
      view = 'detail';
      break;
    }
  }

  function handleSelect(data: { idx: number | string, item: any }) {
  selectedItem = data.item;
  // For cameras, use the camera's id; for others use idx
  selectedId = itemType === 'camera' ? data.item.id : data.idx;
  originalId = selectedId;
  view = 'detail';
}

  function handleEdit(data: { idx: number | string, item: any }) {
  selectedItem = data.item;
  selectedId = itemType === 'camera' ? data.item.id : data.idx;
  originalId = selectedId;
  view = 'edit';
}


  // Track itemType changes to prepare for next dialog open
  $effect(() => {
    if (DEBUG) console.log(`itemType changed to: ${itemType}`);
    // We don't load data here anymore - it will be loaded when the dialog opens
  });

</script>

<Dialog.Root 
  bind:open
  onOpenChange={(isOpen) => {
    if (!isOpen) {
      // Reset state when closing 
      if (itemType === 'ethernet' || itemType === 'ethercat') {
        view = 'detail'; // or 'list' depending on your preference 
        selectedId = null; 
        selectedItem = null; 
      }
      pendingAction = null; 
      confirmDialogOpen = false;
    }
  }}
>
  <Dialog.Portal>
    <Dialog.Overlay />
    <Dialog.Content 
      class="sm:max-w-6xl max-h-[90vh] overflow-hidden flex flex-col"
      trapFocus={true}
      preventScroll={true}
    >
      <Dialog.Header>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Description>{description}</Dialog.Description>
      </Dialog.Header>
    
    <div class="overflow-y-auto pr-1">

    {#if view === 'list'}
      <ConfigList 
        {items}
        onSelect={handleSelect}
        onAdd={handleAdd}
        onEdit={handleEdit}
        onRemoveLast={handleRemove}
        title={`${itemType.charAt(0).toUpperCase() + itemType.slice(1)}s`}
        itemName={itemType.charAt(0).toUpperCase() + itemType.slice(1)}
         getItemContent={(item, index) => {
      // For cameras: display the ID (e.g., "camera-1")
      if (itemType === 'camera') {
        return`Camera ${index}`;
      }
      // For others: display idx + 1
      const label = itemType.charAt(0).toUpperCase() + itemType.slice(1);
      return `${label} ${item.idx !== undefined ? item.idx : index}`;
    }}
  /> {:else if selectedItem}
      {#if itemType !== 'ethercat' && itemType !== 'ethernet'}
        <div class="mb-4">
          <button 
            class="flex items-center text-sm text-blue-600 hover:text-blue-800"
            onclick={showList}
          >
            ← Back to {itemType}s
          </button>
        </div>
      {/if}

      <!-- Render the appropriate specialized config dialog based on itemType -->

      {#if itemType === 'ethercat'}
      <EthercatConfig
        item={selectedItem}
        editMode={true}
        onSave={handleSave}
        onCancel={handleCancel}
        onEdit={() => showEdit()}   
      />
      {:else if itemType === 'ethernet'}
      <EthernetConfig
        item={selectedItem}  
        editMode={true} 
        onSave={handleSave}
        onCancel={handleCancel}
        onEdit={() => showEdit()}
      />
      {:else if itemType === 'camera' && selectedItem}
        <CamerasConfig
          item={selectedItem}
          editMode={view === 'edit'}
          onSave={handleSave}
          onCancel={handleCancel}
          onEdit={() => showEdit()}
        />
        {:else if itemType === 'axis' && selectedItem}
        <AxesConfig
          item={selectedItem}
          editMode={view === 'edit'}
          onSave={handleSave}
          onCancel={handleCancel}
          onEdit={() => showEdit()}
        />
      {:else if itemType === 'group' && selectedItem}
        <GroupsConfig
          item={selectedItem}
          editMode={view === 'edit'}
          onSave={handleSave}
          onCancel={handleCancel}
          onEdit={() => showEdit()}
        />
      {:else if itemType === 'conveyor' && selectedItem}
        <ConveyorsConfig
          item={selectedItem}
          editMode={view === 'edit'}
          onSave={handleSave}
          onCancel={handleCancel}
          onEdit={() => showEdit()}
        />
      {:else if itemType === 'container' && selectedItem}
        <ContainersConfig
          item={selectedItem}
          editMode={view === 'edit'}
          onSave={handleSave}
          onCancel={handleCancel}
          onEdit={() => showEdit()}
        />
      {:else if itemType === 'part' && selectedItem}
        <PartsConfig
          item={selectedItem}
          editMode={view === 'edit'}
          onSave={handleSave}
          onCancel={handleCancel}
          onEdit={() => showEdit()}
        />
      {:else if itemType === 'cycle' && selectedItem}
        <CyclesConfig
          item={selectedItem}
          editMode={view === 'edit'}
          onSave={handleSave}
          onCancel={handleCancel}
          onEdit={() => showEdit()}
        />

      <!-- Add other specialized config dialogs as needed -->
      {:else}
        <!-- Fallback for types without specialized dialogs -->
        <div class="p-4 border rounded-md">
          <h3 class="text-lg font-medium mb-4">{itemType.charAt(0).toUpperCase() + itemType.slice(1)} Configuration</h3>
          <p class="text-muted-foreground">No specialized configuration dialog available for {itemType}.</p>
          <pre class="mt-4 p-4 bg-muted rounded-md overflow-auto">{JSON.stringify(selectedItem, null, 2)}</pre>
          
          <div class="mt-4 flex justify-end gap-2">
            {#if view === 'edit'}
              <button 
                class="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                onclick={() => handleSave(selectedItem)}
              >
                Save
              </button>
              <button 
                class="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/90"
                onclick={handleCancel}
              >
                Cancel
              </button>
            {:else}
              <button 
                class="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                onclick={() => showEdit()}
              >
                Edit
              </button>
            {/if}
          </div>
        </div>
      {/if}
    {/if}
    </div>
    <ConfirmDialog
      open={confirmDialogOpen}
      onOpenChange={(isOpen) => confirmDialogOpen = isOpen}
      title={`Remove ${itemType}`}
      message={`Are you sure you want to remove this ${itemType}? This action cannot be undone.`}
      confirmLabel="Remove"
      onConfirm={() => pendingAction?.()}
      destructive={true}
    />

    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>