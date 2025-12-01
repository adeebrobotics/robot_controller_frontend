<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Badge } from "$lib/components/ui/badge";
  import { Separator } from "$lib/components/ui/separator";
  import type { GroupConfig } from "$lib/stores/controller/group.svelte";
  import type { WorldLimitsType, DeltaType, GantryType, SerialDHType, CylindricalZ, Cuboid, SerialDHConfig, DHParams } from "$lib/types/controller.types";
  
  // Props using Svelte 5 runes
  let { 
    item, 
    editMode = false, 
    onSave, 
    onCancel, 
    onEdit
  } = $props<{
    item: GroupConfig;
    editMode?: boolean;
    onSave: (data: GroupConfig) => void;
    onCancel: () => void;
    onEdit: () => void;
  }>();
  
  // Local state for editing - using $state for reactivity
  let editingGroup = $state<GroupConfig | null>(null);
  let originalGroup = $state<GroupConfig | null>(null);
  
  // Derived group that's never null - fallback to item when not editing
  let group = $derived(editingGroup || item);

  // Initialize editing state when item changes
  $effect(() => {
    if (!item) return;
    
    // Create deep copies to avoid reference issues
    try {
      editingGroup = JSON.parse(JSON.stringify(item));
      originalGroup = JSON.parse(JSON.stringify(item));
    } catch (error) {
      console.error("Error initializing group config:", error);
    }
  });

  // Check if there are unsaved changes
  const hasChanges = $derived(() => {
    if (!editingGroup || !originalGroup) return false;
    
    try {
      return JSON.stringify(editingGroup) !== JSON.stringify(originalGroup);
    } catch (error) {
      console.error("Error comparing groups:", error);
      return false;
    }
  });

  // Reset to original values
  function resetGroupConfig(): void {
    if (!originalGroup) return;
    
    try {
      editingGroup = JSON.parse(JSON.stringify(originalGroup));
    } catch (error) {
      console.error("Error resetting group config:", error);
    }
  }

  // Handle save action
  function handleSave(): void {
    if (editingGroup) {
      onSave(editingGroup);
    }
  }

  // Handle cancel action
  function handleCancel(): void {
    resetGroupConfig();
    onCancel();
  }
  
  function handleAlertDialogChange(open: boolean): void {
    // alertDialogOpen = open;
  }
  
  // Helper function to determine if a group is Delta type
  function isDeltaGroup(group: any | null): boolean {
    return group?.group_type && 'Delta' in group.group_type;
  }
  
  // Helper function to determine if a group is Gantry type
  function isGantryGroup(group: any | null): boolean {
    return group?.group_type && 'Gantry' in group.group_type;
  }

  // Helper funcion to determine if a group is SerialDH type
  function isSerialDHGroup(group: any | null): boolean {
     return group?.group_type && 'SerialDH' in group.group_type;
  }
  
  // Helper function to determine if a group has cylindrical limits
  function hasCylindricalLimits(group: any | null): boolean {
    return group?.world_limits_type && 'CylindricalZ' in group.world_limits_type;
  }
  
  // Helper function to determine if a group has cuboid limits
  function hasCuboidLimits(group: any | null): boolean {
    return group?.world_limits_type && 'Cuboid' in group.world_limits_type;
  }
  
  // Function to switch the group type
  function switchGroupType(type: 'Delta' | 'Gantry' | SerialDH): void {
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
    } else if (type === 'Gantry') {
      editingGroup.group_type = {
        Gantry: {
          x_len: 500.0,
          y_len: 500.0,
          z_len: 300.0
        }
      };
    } else if (type === 'SerialDH') {
    editingGroup.group_type = {
      SerialDH: {
        theta: [0, 0, 0, 0, 0, 0, 0],
        a: [0, 0, 0, 0, 0, 0, 0],
        d: [340, 0, 400, 0, 400, 0, 130],
        alpha: [-90, 90, 0, -90, -90, 90, 0],
        joint_type: [
          'Revolute', 'Revolute', 'Revolute',
          'Revolute', 'Revolute', 'Revolute', 'Revolute'
        ],
        model_name: 'SerialDH Example'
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
    } else if (type === 'Cuboid') {
      editingGroup.world_limits_type = {
        Cuboid: {
          x_min: -500.0,
          x_max: 500.0,
          y_min: -500.0,
          y_max: 500.0,
          z_min: 0.0,
          z_max: 1000.0
        }
      };
    }
  }

  // Handle axis indices input with proper typing
  function handleAxisIndicesInput(e: Event & { currentTarget: HTMLInputElement }): void {
    if (!editingGroup) return;
    const value = e.currentTarget.value;
    const indices = value.split(',').map((v: string) => parseInt(v.trim())).filter((v: number) => !isNaN(v));
    editingGroup.axs_idx_vec = indices;
  }

  // Handle motor angles input with proper typing
  function handleMotorAnglesInput(e: Event & { currentTarget: HTMLInputElement }): void {
    if (!editingGroup?.group_type || !('Delta' in editingGroup.group_type)) return;
    const value = e.currentTarget.value;
    const angles = value.split(',').map((v: string) => parseFloat(v.trim())).filter((v: number) => !isNaN(v));
    editingGroup.group_type.Delta.motor_angles = angles as [number, number, number];
  }
</script>

<!-- Group Config Component -->
<div class="grid gap-4 py-4">
  <!-- Header with Edit/Save/Cancel buttons -->
  <div class="flex justify-between items-center">
    <div class="flex items-center gap-2">
      <h3 class="text-lg font-medium">
        {item.name}
      </h3>
     <Badge variant="outline">
  {#if isDeltaGroup(item)}
    Delta
  {:else if isGantryGroup(item)}
    Gantry
  {:else if isSerialDHGroup(item)}
    SerialDH
  {:else}
    Unknown
  {/if}
</Badge>
    </div>
    
    <div class="flex gap-2">
      {#if editMode}
        <!-- Save/Cancel buttons in edit mode -->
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
          onclick={resetGroupConfig}
        >
          Reset
        </Button>
      {:else}
        <!-- Edit button in view mode -->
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
  
  <div class="text-sm text-muted-foreground line-clamp-2">
    <span>
      Type: {isDeltaGroup(group) ? 'Delta Robot' : isGantryGroup(group) ? 'Gantry' : isSerialDHGroup(group) ? 'SerialDH' : 'Unknown'} • 
      Axes: [{group.axs_idx_vec?.join(', ') || '[]'}] • 
      Blending: {group.blending || 'default'} •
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
      {#if isSerialDHGroup(group) && group.group_type && 'SerialDH' in group.group_type}
        • Size: {group.group_type.SerialDH.theta}×{group.group_type.SerialDH.a}×{group.group_type.SerialDH.d} mm
      {/if}
    </span>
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
                value={editingGroup.axs_idx_vec?.join(', ') || ''}
                oninput={handleAxisIndicesInput}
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
                onclick={() => switchWorldLimitsType('CylindricalZ')}
              >
                Cylindrical
              </Button>
              <Button 
                size="sm" 
                variant={hasCuboidLimits(editingGroup) ? 'default' : 'outline'} 
                onclick={() => switchWorldLimitsType('Cuboid')}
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
                onclick={() => switchGroupType('Delta')}
              >
                Delta Robot
              </Button>
              <Button 
                size="sm" 
                variant={isGantryGroup(editingGroup) ? 'default' : 'outline'} 
                onclick={() => switchGroupType('Gantry')}
              >
                Gantry
              </Button>
              <Button 
                size="sm" 
                variant={isSerialDHGroup(editingGroup) ? 'default' : 'outline'} 
                onclick={() => switchGroupType('SerialDH')}
              >
                SerialDH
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
                  value={editingGroup.group_type?.Delta?.motor_angles?.join(', ') || ''}
                  oninput={handleMotorAnglesInput}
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

<!-- SerialDH Parameters -->
{#if isSerialDHGroup(editingGroup) && editingGroup.group_type && 'SerialDH' in editingGroup.group_type}
  <div class="grid grid-cols-3 gap-4">
     <div class="grid gap-2">
        <Label>Theta (°):</Label>
        <Input 
          type="number"
          bind:value={editingGroup.group_type.SerialDH.Theta}
          disabled={!editMode}
        />
      </div>
      <div class="grid gap-2">
        <Label>a (mm):</Label>
        <Input 
          type="number"
          bind:value={editingGroup.group_type.SerialDH.a}
          disabled={!editMode}
        />
      </div>
      <div class="grid gap-2">
        <Label>d (mm):</Label>
        <Input 
          type="number"
          bind:value={editingGroup.group_type.SerialDH.d}
          disabled={!editMode}
        />
      </div>
      <div class="grid gap-2">
        <Label>alpha (°):</Label>
        <Input 
          type="number"
          bind:value={editingGroup.group_type.SerialDH.alpha}
          disabled={!editMode}
        />
      </div>
    </div>

    <div class="grid gap-2">
      <Label>Joint Types:</Label>
      <Input 
        type="text"
        bind:value={editingGroup.group_type.SerialDH.joint_type}
        disabled={!editMode}
      />
    </div>

    <div class="grid gap-2">
      <Label>Model Name:</Label>
      <Input 
        type="text"
        bind:value={editingGroup.group_type.SerialDH.model_name}
        disabled={!editMode}
      />
    </div>
  
{/if}
