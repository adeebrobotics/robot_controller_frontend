<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Separator } from "$lib/components/ui/separator";
  import * as AlertDialog from "$lib/components/ui/alert-dialog";
  import { controller } from "$lib/stores/controller";
  import { createEventDispatcher } from 'svelte';
  import type { Group, GroupType, WorldLimitsType, DeltaType, GantryType, CylindricalZ, Cuboid } from "$lib/types/controller.types";
  
  // Setup event dispatcher for communicating with parent component
  const dispatch = createEventDispatcher<{
    selectItem: { id: number; name: string };
    returnToList: void;
  }>();
  
  // Optional prop to receive selected item ID from parent
  export let selectedItemId: number | null = null;
  
  // Get controller data from the store
  let controllerData: any;
  const unsubscribe = controller.subscribe(value => {
    controllerData = value;
  });
  
  // Cleanup subscription when component is destroyed
  import { onDestroy } from 'svelte';
  onDestroy(unsubscribe);
  
  // Edit mode state
  let editMode = false;
  
  // Confirmation dialog state
  let alertDialogOpen = false;
  let groupToRemove: number | null = null;
  
  // Use interface from controller.types.ts
  interface GroupConfig extends Group {
    id: number;
    name: string;
  }

  // Initialize groups from controller data
  let groups: GroupConfig[] = [];
  $: if (controllerData?.groups) {
    groups = controllerData.groups.map((group: any, index: number) => ({
      id: index,
      name: `Group ${index + 1}`,
      axs_idx_vec: group.axs_idx_vec,
      pos: group.pos,
      blending: group.blending,
      world_limits_type: group.world_limits_type,
      group_type: group.group_type
    }));
  }

  // Get selected group based on ID from parent
  $: selectedGroup = selectedItemId !== null ? groups.find(g => g.id === selectedItemId) || null : null;
  
  // Create a working copy for editing
  $: editingGroup = selectedGroup ? JSON.parse(JSON.stringify(selectedGroup)) : null;
  
  // Store original values for detecting changes
  let originalGroupConfig: GroupConfig | null = null;
  
  // Check if form has been modified
  $: formChanged = editingGroup && originalGroupConfig ? 
                   JSON.stringify(editingGroup) !== JSON.stringify(originalGroupConfig) : 
                   false;
  
  // Reset groupToRemove when alertDialogOpen becomes false
  $: if (alertDialogOpen === false && groupToRemove !== null) {
    groupToRemove = null;
  }

  // Reset component state when selectedItemId becomes null (dialog closed)
  $: if (selectedItemId === null) {
    resetComponentState();
  }

  // Function to reset component state
  function resetComponentState(): void {
    editMode = false;
    originalGroupConfig = null;
    editingGroup = null;
  }

  function showGroupConfig(group: GroupConfig): void {
    dispatch('selectItem', { id: group.id, name: group.name });
    // Store original config for comparison
    originalGroupConfig = JSON.parse(JSON.stringify(group));
    // Start in view mode
    editMode = false;
  }
  
  function editGroupConfig(group: GroupConfig, event: Event): void {
    // Prevent the event from bubbling up to parent elements
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    
    dispatch('selectItem', { id: group.id, name: group.name });
    // Store original config for comparison
    originalGroupConfig = JSON.parse(JSON.stringify(group));
    // Start directly in edit mode
    editMode = true;
  }

  function returnToList(): void {
    // If in edit mode with changes, confirm before leaving
    if (editMode && formChanged) {
      if (confirm('You have unsaved changes. Discard changes?')) {
        dispatch('returnToList');
      }
    } else {
      dispatch('returnToList');
    }
  }

  function addNewGroup(): void {
    // Create with Delta type by default
    const newGroup: GroupConfig = { 
      id: groups.length,
      name: `Group ${groups.length + 1}`,
      axs_idx_vec: [0, 1, 2, 3],
      pos: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0] as [number, number, number, number, number, number],
      blending: "quintic",
      world_limits_type: {
        CylindricalZ: {
          z_min: 650.0,
          z_max: 850.0,
          r_xy_max: 400.0
        }
      },
      group_type: {
        Delta: {
          base_radius: 250.0,
          base_offset: 90.0,
          upper_arm_length: 415.0,
          lower_arm_length: 800.0,
          platform_offset: 75.0,
          platform_radius: 75.0,
          motor_angles: [0.0, 120.0, 240.0] as [number, number, number],
          upper_arm_mass: 1.5,
          lower_arm_mass: 0.75,
          lower_plate_mass: 1.25,
          upper_arm_cm_radius: 175.0,
          upper_arm_cm_inertia: 35000.0
        }
      }
    };
    
    // Add temporarily and select it
    groups = [...groups, newGroup];
    showGroupConfig(newGroup);
    // Start in edit mode for new groups
    editMode = true;
  }

  function toggleEditMode(): void {
    if (editMode && formChanged) {
      // Save configuration if in edit mode with changes
      saveGroupConfig();
    } else {
      // Toggle edit mode
      editMode = !editMode;
    }
  }

  function saveGroupConfig(): void {
    if (!editingGroup) return;
    
    const index = groups.findIndex(g => g.id === editingGroup.id);
    
    if (index >= 0) {
      // Update existing group
      groups[index] = { ...editingGroup };
      
      // Update controller store
      controller.update(current => {
        const newGroups = [...current.groups];
        newGroups[index] = {
          axs_idx_vec: editingGroup.axs_idx_vec,
          pos: editingGroup.pos,
          blending: editingGroup.blending,
          world_limits_type: editingGroup.world_limits_type,
          group_type: editingGroup.group_type
        };
        return { ...current, groups: newGroups };
      });
    }
    
    // Update original values after saving
    originalGroupConfig = JSON.parse(JSON.stringify(editingGroup));
    
    // Exit edit mode
    editMode = false;
  }

  function confirmRemoveGroup(id: number, event: Event): void {
    // Prevent the event from bubbling up to parent elements
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    
    groupToRemove = id;
    alertDialogOpen = true;
  }
  
  function removeGroup(): void {
    if (groupToRemove !== null) {
      // Filter out the group to remove
      groups = groups.filter(group => group.id !== groupToRemove);
      
      // Update controller store
      controller.update(current => ({
        ...current,
        groups: current.groups.filter((_, index) => index !== groupToRemove)
      }));
      
      // Close the dialog and reset state
      alertDialogOpen = false;
      groupToRemove = null;
      
      // Return to list view
      dispatch('returnToList');
    }
  }
  
  function handleAlertDialogChange(open: boolean): void {
    alertDialogOpen = open;
    // If dialog is closed without removing, reset the groupToRemove
    if (!open && groupToRemove !== null) {
      groupToRemove = null;
    }
  }
  
  function resetGroupConfig(): void {
    if (originalGroupConfig && editingGroup) {
      // Create a new object to trigger reactivity
      editingGroup = JSON.parse(JSON.stringify(originalGroupConfig));
    }
  }

  // Helper function to determine if a group is Delta type
  function isDeltaGroup(group: any | null): boolean {
    return !!group?.group_type && 'Delta' in group.group_type;
  }

  // Helper function to determine if a group is Gantry type
  function isGantryGroup(group: any | null): boolean {
    return !!group?.group_type && 'Gantry' in group.group_type;
  }

  // Helper function to determine if a group has cylindrical limits
  function hasCylindricalLimits(group: any | null): boolean {
    return !!group?.world_limits_type && 'CylindricalZ' in group.world_limits_type;
  }

  // Helper function to determine if a group has cuboid limits
  function hasCuboidLimits(group: any | null): boolean {
    return !!group?.world_limits_type && 'Cuboid' in group.world_limits_type;
  }

  // Function to switch the group type
  function switchGroupType(type: 'Delta' | 'Gantry'): void {
    if (!editingGroup) return;
    
    if (type === 'Delta') {
      editingGroup.group_type = {
        Delta: {
          base_radius: 250.0,
          base_offset: 90.0,
          upper_arm_length: 415.0,
          lower_arm_length: 800.0,
          platform_offset: 75.0,
          platform_radius: 75.0,
          motor_angles: [0.0, 120.0, 240.0] as [number, number, number],
          upper_arm_mass: 1.5,
          lower_arm_mass: 0.75,
          lower_plate_mass: 1.25,
          upper_arm_cm_radius: 175.0,
          upper_arm_cm_inertia: 35000.0
        }
      };
    } else {
      editingGroup.group_type = {
        Gantry: {
          x_len: 500.0,
          y_len: 500.0,
          z_len: 300.0
        }
      };
    }
  }

  // Function to switch the world limits type
  function switchWorldLimitsType(type: 'CylindricalZ' | 'Cuboid'): void {
    if (!editingGroup) return;
    
    if (type === 'CylindricalZ') {
      editingGroup.world_limits_type = {
        CylindricalZ: {
          z_min: 650.0,
          z_max: 850.0,
          r_xy_max: 400.0
        }
      };
    } else {
      editingGroup.world_limits_type = {
        Cuboid: {
          x_min: -500.0,
          x_max: 500.0,
          y_min: -500.0,
          y_max: 500.0,
          z_min: 0.0,
          z_max: 500.0
        }
      };
    }
  }
</script>

{#if selectedItemId === null}
  <!-- List View -->
  <div class="grid gap-4 py-4">
    <div class="grid gap-2">
      <div class="flex justify-between items-center">
        <h3 class="text-lg font-medium">Configured Groups</h3>
        <Button size="sm" variant="outline" on:click={addNewGroup}>Add Group</Button>
      </div>
      
      {#each groups as group}
        <div 
          class="border rounded-md p-3 grid gap-2 cursor-pointer hover:bg-muted/50" 
          on:click={() => showGroupConfig(group)}
          on:keydown={(e) => { if (e.key === 'Enter' || e.key === ' ') showGroupConfig(group); }}
          tabindex="0"
          role="button"
          aria-label="Configure {group.name}"
        >
          <div class="flex justify-between items-center">
            <h4 class="font-medium">{group.name}</h4>
            <div class="flex gap-2">
              <Button size="sm" variant="outline" on:click={(e) => { 
                e.stopPropagation(); 
                e.preventDefault();
                editGroupConfig(group, e); 
                return false;
              }}>Edit</Button>
              <Button 
                size="sm" 
                variant="destructive" 
                on:click={(e) => { 
                  e.stopPropagation(); 
                  e.preventDefault();
                  confirmRemoveGroup(group.id, e);
                  return false;
                }}
              >
                Remove
              </Button>
            </div>
          </div>
          <div class="text-sm text-muted-foreground line-clamp-2">
            <span>
              Type: {isDeltaGroup(group) ? 'Delta Robot' : isGantryGroup(group) ? 'Gantry' : 'Unknown'} • 
              Axes: [{group.axs_idx_vec.join(', ')}] • 
              Blending: {group.blending} •
              Limits: {hasCylindricalLimits(group) ? 'Cylindrical' : hasCuboidLimits(group) ? 'Cuboid' : 'Unknown'}
              {#if hasCylindricalLimits(group) && group.world_limits_type && 'CylindricalZ' in group.world_limits_type}
                 (Z: {group.world_limits_type.CylindricalZ.z_min} to {group.world_limits_type.CylindricalZ.z_max} mm)
              {/if}
              {#if isDeltaGroup(group) && group.group_type && 'Delta' in group.group_type} 
                • Arm: {group.group_type.Delta.upper_arm_length}/{group.group_type.Delta.lower_arm_length} mm
              {/if}
              {#if isGantryGroup(group) && group.group_type && 'Gantry' in group.group_type}
                • Size: {group.group_type.Gantry.x_len}×{group.group_type.Gantry.y_len}×{group.group_type.Gantry.z_len} mm
              {/if}
            </span>
          </div>
        </div>
      {/each}
    </div>
  </div>
{:else}
  <!-- Edit View with scrollable content -->
  <div class="grid gap-4 py-4 overflow-y-auto max-h-[70vh]">
    <!-- Back Button - Sticky at the top -->
    <div class="flex justify-between items-center sticky top-0 bg-white z-10 py-2">
      <Button size="sm" variant="outline" on:click={returnToList}>← Back to List</Button>
      <div class="flex gap-2">
        <Button size="sm" variant={editMode ? 'outline' : 'default'} on:click={toggleEditMode}>
          {editMode ? 'Save' : 'Edit'}
        </Button>
        {#if editMode}
          <Button size="sm" variant="outline" on:click={resetGroupConfig}>Reset</Button>
        {/if}
      </div>
    </div>

    {#if editingGroup}
      <div class="grid gap-6">
        <!-- Basic Group Info Section -->
        <div class="grid gap-4">
          <h3 class="text-lg font-medium">Basic Information</h3>
          
          <!-- Axis Indices and Blending on same row -->
          <div class="grid grid-cols-2 gap-4">
            <div class="grid gap-2">
              <Label>Axis Indices:</Label>
              <Input 
                type="text" 
                value={editingGroup.axs_idx_vec.join(', ')}
                on:input={(e) => {
                  if (!editingGroup) return;
                  // Parse comma-separated values
                  const value = e.currentTarget.value;
                  const indices = value.split(',').map(v => parseInt(v.trim())).filter(v => !isNaN(v));
                  editingGroup.axs_idx_vec = indices;
                }}
                disabled={!editMode}
              />
            </div>
            <div class="grid gap-2">
              <Label>Blending Function:</Label>
              <Input 
                type="text" 
                bind:value={editingGroup.blending}
                disabled={!editMode}
              />
            </div>
          </div>

          <!-- Position - now without extra borders -->
          <div class="grid gap-2">
            <Label>Position:</Label>
            <div class="grid grid-cols-2 gap-4">
              <!-- XYZ group -->
              <div class="grid gap-2">
                <Label class="font-medium">Translation (mm)</Label>
                <div class="grid grid-cols-3 gap-2">
                  {#each editingGroup.pos.slice(0, 3) as value, i}
                    <div class="grid gap-1">
                      <Label class="text-xs">{['X', 'Y', 'Z'][i]}:</Label>
                      <Input 
                        type="number" 
                        bind:value={editingGroup.pos[i]}
                        disabled={!editMode}
                      />
                    </div>
                  {/each}
                </div>
              </div>
              
              <!-- Rotation group -->
              <div class="grid gap-2">
                <Label class="font-medium">Rotation (degrees)</Label>
                <div class="grid grid-cols-3 gap-2">
                  {#each editingGroup.pos.slice(3, 6) as value, i}
                    <div class="grid gap-1">
                      <Label class="text-xs">{['RX', 'RY', 'RZ'][i]}:</Label>
                      <Input 
                        type="number" 
                        bind:value={editingGroup.pos[i+3]}
                        disabled={!editMode}
                      />
                    </div>
                  {/each}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- World Limits Section with Type Selector -->
        <Separator />
        <div class="flex justify-between items-center">
          <h3 class="text-lg font-medium">Workspace Limits</h3>
          {#if editMode}
            <div class="flex gap-2">
              <Button 
                size="sm" 
                variant={hasCylindricalLimits(editingGroup) ? 'default' : 'outline'} 
                on:click={() => switchWorldLimitsType('CylindricalZ')}
              >
                Cylindrical
              </Button>
              <Button 
                size="sm" 
                variant={hasCuboidLimits(editingGroup) ? 'default' : 'outline'} 
                on:click={() => switchWorldLimitsType('Cuboid')}
              >
                Cuboid
              </Button>
            </div>
          {:else}
            <div class="text-sm text-muted-foreground">
              {hasCylindricalLimits(editingGroup) ? 'Cylindrical' : hasCuboidLimits(editingGroup) ? 'Cuboid' : 'None'}
            </div>
          {/if}
        </div>

        <!-- World Limits -->
        {#if hasCylindricalLimits(editingGroup) && editingGroup.world_limits_type && 'CylindricalZ' in editingGroup.world_limits_type}
          <div class="grid gap-4">
            <div class="grid grid-cols-3 gap-4">
              <div class="grid gap-2">
                <Label>Z Minimum (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.world_limits_type.CylindricalZ.z_min}
                  disabled={!editMode}
                />
              </div>
              <div class="grid gap-2">
                <Label>Z Maximum (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.world_limits_type.CylindricalZ.z_max}
                  disabled={!editMode}
                />
              </div>
              <div class="grid gap-2">
                <Label>XY Radius (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.world_limits_type.CylindricalZ.r_xy_max}
                  disabled={!editMode}
                />
              </div>
            </div>
          </div>
        {/if}
        
        <!-- Cuboid World Limits -->
        {#if hasCuboidLimits(editingGroup) && editingGroup.world_limits_type && 'Cuboid' in editingGroup.world_limits_type}
          <div class="grid gap-4">
            <div class="grid grid-cols-3 gap-4">
              <div class="grid gap-2">
                <Label>X Minimum (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.world_limits_type.Cuboid.x_min}
                  disabled={!editMode}
                />
              </div>
              <div class="grid gap-2">
                <Label>X Maximum (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.world_limits_type.Cuboid.x_max}
                  disabled={!editMode}
                />
              </div>
            </div>
            <div class="grid grid-cols-3 gap-4">
              <div class="grid gap-2">
                <Label>Y Minimum (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.world_limits_type.Cuboid.y_min}
                  disabled={!editMode}
                />
              </div>
              <div class="grid gap-2">
                <Label>Y Maximum (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.world_limits_type.Cuboid.y_max}
                  disabled={!editMode}
                />
              </div>
            </div>
            <div class="grid grid-cols-3 gap-4">
              <div class="grid gap-2">
                <Label>Z Minimum (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.world_limits_type.Cuboid.z_min}
                  disabled={!editMode}
                />
              </div>
              <div class="grid gap-2">
                <Label>Z Maximum (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.world_limits_type.Cuboid.z_max}
                  disabled={!editMode}
                />
              </div>
            </div>
          </div>
        {/if}

        <!-- Robot Type Section with Toggle -->
        <Separator />
        <div class="flex justify-between items-center">
          <h3 class="text-lg font-medium">Robot Type</h3>
          {#if editMode}
            <div class="flex gap-2">
              <Button 
                size="sm" 
                variant={isDeltaGroup(editingGroup) ? 'default' : 'outline'} 
                on:click={() => switchGroupType('Delta')}
              >
                Delta Robot
              </Button>
              <Button 
                size="sm" 
                variant={isGantryGroup(editingGroup) ? 'default' : 'outline'} 
                on:click={() => switchGroupType('Gantry')}
              >
                Gantry
              </Button>
            </div>
          {:else}
            <div class="text-sm text-muted-foreground">
              {isDeltaGroup(editingGroup) ? 'Delta Robot' : isGantryGroup(editingGroup) ? 'Gantry' : 'None'}
            </div>
          {/if}
        </div>

        <!-- Delta Parameters -->
        {#if isDeltaGroup(editingGroup) && editingGroup.group_type && 'Delta' in editingGroup.group_type}
          <div class="grid gap-4">
            <div class="grid grid-cols-3 gap-4">
              <div class="grid gap-2">
                <Label>Base Radius (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.group_type.Delta.base_radius}
                  disabled={!editMode}
                />
              </div>
              <div class="grid gap-2">
                <Label>Base Offset (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.group_type.Delta.base_offset}
                  disabled={!editMode}
                />
              </div>
              <div class="grid gap-2">
                <Label>Motor Angles:</Label>
                <Input 
                  type="text" 
                  value={editingGroup.group_type.Delta.motor_angles.join(', ')}
                  on:input={(e) => {
                    if (!editingGroup?.group_type?.Delta) return;
                    // Parse comma-separated values
                    const value = e.currentTarget.value;
                    const angles = value.split(',').map(v => parseFloat(v.trim())).filter(v => !isNaN(v));
                    editingGroup.group_type.Delta.motor_angles = angles;
                  }}
                  disabled={!editMode}
                />
              </div>
            </div>
            
            <!-- Arm parameters -->
            <div class="grid grid-cols-2 gap-4">
              <div class="grid gap-2">
                <Label>Upper Arm Length (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.group_type.Delta.upper_arm_length}
                  disabled={!editMode}
                />
              </div>
              <div class="grid gap-2">
                <Label>Lower Arm Length (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.group_type.Delta.lower_arm_length}
                  disabled={!editMode}
                />
              </div>
            </div>
            
            <!-- Platform parameters -->
            <div class="grid grid-cols-2 gap-4">
              <div class="grid gap-2">
                <Label>Platform Offset (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.group_type.Delta.platform_offset}
                  disabled={!editMode}
                />
              </div>
              <div class="grid gap-2">
                <Label>Platform Radius (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.group_type.Delta.platform_radius}
                  disabled={!editMode}
                />
              </div>
            </div>
            
            <Separator />
            <h4 class="font-medium">Advanced Parameters</h4>
            
            <!-- Mass parameters -->
            <div class="grid grid-cols-3 gap-4">
              <div class="grid gap-2">
                <Label>Upper Arm Mass (kg):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.group_type.Delta.upper_arm_mass}
                  disabled={!editMode}
                />
              </div>
              <div class="grid gap-2">
                <Label>Lower Arm Mass (kg):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.group_type.Delta.lower_arm_mass}
                  disabled={!editMode}
                />
              </div>
              <div class="grid gap-2">
                <Label>Lower Plate Mass (kg):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.group_type.Delta.lower_plate_mass}
                  disabled={!editMode}
                />
              </div>
            </div>
            
            <!-- CM parameters -->
            <div class="grid grid-cols-2 gap-4">
              <div class="grid gap-2">
                <Label>Upper Arm CM Radius (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.group_type.Delta.upper_arm_cm_radius}
                  disabled={!editMode}
                />
              </div>
              <div class="grid gap-2">
                <Label>Upper Arm CM Inertia:</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.group_type.Delta.upper_arm_cm_inertia}
                  disabled={!editMode}
                />
              </div>
            </div>
          </div>
        {/if}

        <!-- Gantry Parameters -->
        {#if isGantryGroup(editingGroup) && editingGroup.group_type && 'Gantry' in editingGroup.group_type}
          <div class="grid gap-4">
            <div class="grid grid-cols-3 gap-4">
              <div class="grid gap-2">
                <Label>X Length (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.group_type.Gantry.x_len}
                  disabled={!editMode}
                />
              </div>
              <div class="grid gap-2">
                <Label>Y Length (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.group_type.Gantry.y_len}
                  disabled={!editMode}
                />
              </div>
              <div class="grid gap-2">
                <Label>Z Length (mm):</Label>
                <Input 
                  type="number" 
                  bind:value={editingGroup.group_type.Gantry.z_len}
                  disabled={!editMode}
                />
              </div>
            </div>
          </div>
        {/if}
      </div>
    {/if}
  </div>
{/if}

<!-- Remove Confirmation Dialog -->
<AlertDialog.Root bind:open={alertDialogOpen} onOpenChange={handleAlertDialogChange}>
  <AlertDialog.Portal>
    <AlertDialog.Overlay class="fixed inset-0 bg-black/50" />
    <AlertDialog.Content class="fixed left-[50%] top-[50%] max-h-[85vh] w-[90vw] max-w-[500px] translate-x-[-50%] translate-y-[-50%] rounded-[6px] bg-white p-[25px] shadow-[hsl(206_22%_7%_/_35%)_0px_10px_38px_-10px,_hsl(206_22%_7%_/_20%)_0px_10px_20px_-15px] focus:outline-none">
      <AlertDialog.Header>
        <AlertDialog.Title class="text-lg font-semibold">
          Remove Group
        </AlertDialog.Title>
        <AlertDialog.Description class="text-muted-foreground mt-2">
          Are you sure you want to remove this group? This action cannot be undone.
        </AlertDialog.Description>
      </AlertDialog.Header>
      <AlertDialog.Footer class="mt-4 flex justify-end gap-3">
        <AlertDialog.Cancel asChild>
          <Button size="sm" variant="outline">Cancel</Button>
        </AlertDialog.Cancel>
        <AlertDialog.Action asChild>
          <Button size="sm" variant="destructive" on:click={removeGroup}>Remove</Button>
        </AlertDialog.Action>
      </AlertDialog.Footer>
    </AlertDialog.Content>
  </AlertDialog.Portal>
</AlertDialog.Root>
