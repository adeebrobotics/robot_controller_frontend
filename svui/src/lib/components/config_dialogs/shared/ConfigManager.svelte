<script lang="ts">
  // TODO: assume selectedId always corrospond to an existing item, and we can simplify the code?

  import { DEBUG } from '$lib/config/debug';
  import { logger } from '$lib/utils/logger';
  import { toast } from 'svelte-sonner';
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
  import { CfgType } from '$lib/types/config.types';
  import { toSingularName, toPluralName } from '$lib/adapters/entity-naming.adapter';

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
  }: {
    item?: any;  // Generic item prop for detail/edit views - can be typed more specifically if needed
    store: any;
    itemType: CfgType;
    returnToParent?: () => void;
    createNewItem: (type: CfgType) => any;  // Function to create new items
    // Dialog prop types
    open?: boolean;
    title?: string;
    description?: string;
    widthClass?: string;
  } = $props();

  let wasDialogOpen = false;

  // Load data only when the dialog transitions from closed to open.
  // Configuration updates caused by Save must not reinitialize the view.
  $effect(() => {
    if (DEBUG) console.log(`[ConfigManager] open flag changed: ${open}`);

    if (open && !wasDialogOpen) {
      wasDialogOpen = true;
      if (DEBUG) console.log(`[ConfigManager] Dialog opened, loading data for ${itemType}`);
      loadConfigData();
    } else if (!open && wasDialogOpen) {
      wasDialogOpen = false;
    }
  });
  
  // State for view management
  let view = $state<'list' | 'detail' | 'edit'>('list');
  let selectedUid = $state<string | null>(null);
  let pendingAction = $state<(() => void) | null>(null);
  let confirmDialogOpen = $state(false);
  
  let items = $state<any[]>([]);

  let selectedItem = $derived.by(() => {
    if (itemType === CfgType.ETHERCAT || itemType === CfgType.ETHERNET) {
      return items[0] ?? null;
    }
    if (!selectedUid) return null;
    return items.find((i: any) => i._uid === selectedUid) ?? null;
  });

  let selectedIndex = $derived.by(() => {
    if (itemType === CfgType.ETHERCAT || itemType === CfgType.ETHERNET) return 0;
    if (!selectedUid) return -1;
    return items.findIndex((i: any) => i._uid === selectedUid);
  });
  
  // View handlers
  function showList() {
    view = 'list';
    selectedUid = null;
  }
  
  function showDetail(uid: string) {
    if (DEBUG) console.log("Showing detail for UID:", uid);  
    selectedUid = uid;
    view = 'detail';
  }
  
  function showEdit(uid: string | null = selectedUid) {
    if (uid !== null) {
      selectedUid = uid;
      view = 'edit';
    }
  }
  
  // CRUD operations
  function handleAdd() {
    let addResult: any = { success: false, error: `Unsupported item type: ${itemType}` };

    switch (itemType) {
      case CfgType.AXIS: {
        const itemData = createNewItem ? createNewItem(CfgType.AXIS) : store.createNewAxis?.();
        addResult = store.addAxis(itemData);
        break;
      }
      case CfgType.CAMERA: {
        const cameraCount = store.getCameras?.()?.length ?? items.length;
        const newCamera = store.createNewCamera ? store.createNewCamera(cameraCount) : createNewItem(CfgType.CAMERA);
        addResult = store.addCamera(newCamera);
        break;
      }
      case CfgType.PART: {
        const itemData = createNewItem ? createNewItem(CfgType.PART) : store.createNewPart?.();
        addResult = store.addPart(itemData);
        break;
      }
      case CfgType.CONVEYOR: {
        const itemData = createNewItem ? createNewItem(CfgType.CONVEYOR) : store.createNewConveyor?.();
        addResult = store.addConveyor(itemData);
        break;
      }
      case CfgType.CONTAINER: {
        const itemData = createNewItem ? createNewItem(CfgType.CONTAINER) : store.createNewContainer?.();
        addResult = store.addContainer(itemData);
        break;
      }
      case CfgType.CYCLE: {
        const itemData = createNewItem ? createNewItem(CfgType.CYCLE) : store.createNewCycle?.();
        addResult = store.addCycle(itemData);
        break;
      }
      case CfgType.GROUP: {
        const itemData = createNewItem ? createNewItem(CfgType.GROUP) : store.createNewGroup?.();
        addResult = store.addGroup(itemData);
        break;
      }
    }

    if (!addResult || !addResult.success) {
      const errorMsg = addResult?.error || `Failed to add ${toSingularName(itemType)}`;
      console.error(errorMsg);
      toast.error(errorMsg);
      return;
    }

    // Refresh local items and open edit mode for the newly created item
    loadConfigData();
    const createdUid = addResult.item?._uid ?? items[items.length - 1]?._uid;
    showEdit(createdUid);
  }
  
  // Handle save operation
  function handleSave(data: any) {
    if (DEBUG) console.log("Saving item:", {...data}, "UID:", selectedUid, "Index:", selectedIndex);

    const previousUid = selectedUid;
    const previousIndex = selectedIndex;
    let saveResult: any;
    const targetIdx = previousIndex >= 0 ? previousIndex : undefined;

    switch (itemType) {
      case CfgType.AXIS: saveResult = store.updateAxis(data, targetIdx); break;
      case CfgType.CAMERA: saveResult = store.updateCamera(data, undefined, targetIdx); break;
      case CfgType.PART: saveResult = store.updatePart(data, targetIdx); break;
      case CfgType.CONVEYOR: saveResult = store.updateConveyor(data, targetIdx); break;
      case CfgType.CONTAINER: saveResult = store.updateContainer(data, targetIdx); break;
      case CfgType.CYCLE: saveResult = store.updateCycle(data, targetIdx); break;
      case CfgType.GROUP: saveResult = store.updateGroup(data, targetIdx); break;
      case CfgType.ETHERCAT: saveResult = store.updateEthercatConfig(data); break;
      case CfgType.ETHERNET: saveResult = store.updateEthernetConfig(data); break; 
    }

    if (saveResult && saveResult.success === false) {
      toast.error(saveResult.error || `Failed to save ${toSingularName(itemType)}`);
      return;
    }

    toast.success(`Saved ${toSingularName(itemType)}`);
    loadConfigData(false);

    if (itemType === CfgType.ETHERCAT || itemType === CfgType.ETHERNET) {
      view = 'detail';
    } else {
      const savedUid = data._uid ?? previousUid;
      const savedItem = savedUid
        ? items.find((item: any) => item._uid === savedUid)
        : items[previousIndex];

      selectedUid = savedItem?._uid
        ?? (previousIndex >= 0 ? items[previousIndex]?._uid ?? null : null);
      view = 'detail';
    }
  }
  
  // Handle cancel operation
  function handleCancel() {
    if (view === 'edit') {
      if (selectedUid !== null) {
        showDetail(selectedUid);
      }
    } else {
      showList();
    }
  }
  
  // Handle remove operation
  function handleRemove(uid: string, item: any, index: number) {
    const targetIdx = index !== undefined ? index : items.findIndex(i => i._uid === uid);

    // Enforce backend constraint via domain-specific canRemove checks
    let check: { allowable: boolean; reason?: string } = { allowable: true };
    switch (itemType) {
      case CfgType.AXIS:      check = store.canRemoveAxis(targetIdx); break;
      case CfgType.CAMERA:    check = store.canRemoveCamera(targetIdx); break;
      case CfgType.GROUP:     check = store.canRemoveGroup(targetIdx); break;
      case CfgType.CONVEYOR:  check = store.canRemoveConveyor(targetIdx); break;
      case CfgType.CONTAINER: check = store.canRemoveContainer(targetIdx); break;
      case CfgType.PART:      check = store.canRemovePart(targetIdx); break;
      case CfgType.CYCLE:     check = store.canRemoveCycle(targetIdx); break;
    }

    if (!check.allowable) {
      const msg = check.reason || `Only the last ${toSingularName(itemType)} (index ${items.length - 1}) can be removed in this version`;
      toast.error(msg);
      return;
    }

    pendingAction = () => {
      let result: any;
      switch (itemType) {
        case CfgType.AXIS:      result = store.removeAxis(targetIdx); break;
        case CfgType.CAMERA:    result = store.removeCamera(targetIdx); break;
        case CfgType.PART:      result = store.removePart(targetIdx); break;
        case CfgType.CONVEYOR:  result = store.removeConveyor(targetIdx); break;
        case CfgType.CONTAINER: result = store.removeContainer(targetIdx); break;
        case CfgType.CYCLE:     result = store.removeCycle(targetIdx); break;
        case CfgType.GROUP:     result = store.removeGroup(targetIdx); break;
      }

      if (result && result.success === false) {
        toast.error(result.error || `Failed to remove ${toSingularName(itemType)}`);
        return;
      }

      toast.success(`Removed ${toSingularName(itemType)}`);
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

  // Load configuration data based on the current itemType
  function loadConfigData(resetView = true) {
    if (DEBUG) console.log(`Loading config data for itemType: ${itemType}`); 
    // Reset view state when opening/loading the dialog, but preserve it after save.
    if (resetView && itemType !== CfgType.ETHERCAT && itemType !== CfgType.ETHERNET) { 
      view = 'list';
      selectedUid = null;
    }
    
    // Then load the appropriate data
    switch (itemType) {
      case CfgType.AXIS: 
        items = store.getAxes?.() || []; 
        break;
      case CfgType.PART: 
        items = store.getParts?.() || []; 
        break;
      case CfgType.CAMERA: 
        items = store.getCameras?.() || []; 
        break;
      case CfgType.CONVEYOR: 
        items = store.getConveyors?.() || []; 
        break;
      case CfgType.CONTAINER: 
        items = store.getContainers?.() || []; 
        break;
      case CfgType.CYCLE: 
        items = store.getCycles?.() || [];
        break;
      case CfgType.GROUP: 
        items = store.getGroups?.() || []; 
        break;
      case CfgType.ETHERCAT: 
        const ethercatConfig = store.getEthercatConfig?.();
        items = ethercatConfig ? [ethercatConfig] : [];
        selectedUid = 'ethercat';
        view = 'detail';
        break;
      case CfgType.ETHERNET:
        const ethernetConfig = store.getEthernetConfig?.();
        items = ethernetConfig ? [ethernetConfig] : [];
        selectedUid = 'ethernet';
        view = 'detail';
        break;
    }
  }

  function handleSelect(uid: string) {
    showDetail(uid);
  }

  function handleEdit(uid: string) {
    showEdit(uid);
  }

  // Track itemType changes to prepare for next dialog open
  $effect(() => {
    if (DEBUG) console.log(`itemType changed to: ${itemType}`);
  });

</script>

<Dialog.Root 
  bind:open
  onOpenChange={(isOpen) => {
    if (!isOpen) {
      // Reset state when closing 
      if (itemType === CfgType.ETHERNET || itemType === CfgType.ETHERCAT) {
        view = 'detail';
      } else {
        view = 'list';
      }
      selectedUid = null;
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
        title={toPluralName(itemType)}
        itemName={toSingularName(itemType)}
        getItemContent={(item: { id?: string }, index: number) => {
          if (itemType === CfgType.CAMERA) {
            return item.id || `Camera ${index}`;
          }
          return `${toSingularName(itemType)} ${index}`;
        }}
      />
 {:else if selectedItem}

      <!-- Render the appropriate specialized config dialog based on itemType -->

      {#if itemType === CfgType.ETHERCAT}
      <EthercatConfig
        item={selectedItem}
        editMode={view === 'edit'}
        onSave={handleSave}
        onCancel={handleCancel}
        onEdit={() => showEdit()}   
      />
      {:else if itemType === CfgType.ETHERNET}
      <EthernetConfig
        item={selectedItem}
        editMode={view === 'edit'}
        onSave={handleSave}
        onCancel={handleCancel}
        onEdit={() => showEdit()}
      />
      {:else if itemType === CfgType.CAMERA && selectedItem}
        <CamerasConfig
          item={selectedItem}
          editMode={view === 'edit'}
          onSave={handleSave}
          onCancel={handleCancel}
          onEdit={() => showEdit()}
          onBack={showList}
        />
        {:else if itemType === CfgType.AXIS && selectedItem}
        <AxesConfig
          item={selectedItem}
          editMode={view === 'edit'}
          onSave={handleSave}
          onCancel={handleCancel}
          onEdit={() => showEdit()}
          onBack={showList}
        />
      {:else if itemType === CfgType.GROUP && selectedItem}
        <GroupsConfig
          item={selectedItem}
          editMode={view === 'edit'}
          onSave={handleSave}
          onCancel={handleCancel}
          onEdit={() => showEdit()}
          onBack={showList}
        />
      {:else if itemType === CfgType.CONVEYOR && selectedItem}
        <ConveyorsConfig
          item={selectedItem}
          editMode={view === 'edit'}
          onSave={handleSave}
          onCancel={handleCancel}
          onEdit={() => showEdit()}
          onBack={showList}
        />
      {:else if itemType === CfgType.CONTAINER && selectedItem}
        <ContainersConfig
          item={selectedItem}
          editMode={view === 'edit'}
          onSave={handleSave}
          onCancel={handleCancel}
          onEdit={() => showEdit()}
          onBack={showList}
        />
      {:else if itemType === CfgType.PART && selectedItem}
        <PartsConfig
          item={selectedItem}
          editMode={view === 'edit'}
          onSave={handleSave}
          onCancel={handleCancel}
          onEdit={() => showEdit()}
          onBack={showList}
        />
      {:else if itemType === CfgType.CYCLE && selectedItem}
        <CyclesConfig
          item={selectedItem}
          editMode={view === 'edit'}
          onSave={handleSave}
          onCancel={handleCancel}
          onEdit={() => showEdit()}
          onBack={showList}
        />

      <!-- Add other specialized config dialogs as needed -->
      {:else}
        <!-- Fallback for types without specialized dialogs -->
        <div class="p-4 border rounded-md">
          <h3 class="text-lg font-medium mb-4">{toSingularName(itemType)} Configuration</h3>
          <p class="text-muted-foreground">No specialized configuration dialog available for {toSingularName(itemType)}.</p>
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
      onOpenChange={(isOpen: boolean) => confirmDialogOpen = isOpen}
      title={`Remove ${toSingularName(itemType)}`}
      message={`Are you sure you want to remove this ${toSingularName(itemType)}? This action cannot be undone.`}
      confirmLabel="Remove"
      onConfirm={() => pendingAction?.()}
      onCancel={() => pendingAction = null}
      destructive={true}
    />

    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
