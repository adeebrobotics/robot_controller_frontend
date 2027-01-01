<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Badge } from "$lib/components/ui/badge";
  import { Separator } from "$lib/components/ui/separator";
  import type { GroupConfig } from "$lib/stores/controller/group.svelte";
  import type {WorldLimitsType, DeltaType, GantryType, SerialDHType, CylindricalZ, Cuboid, EndEffectorType, EndEffector} from "$lib/types/config.types";
  import { config } from '$lib/stores/controller/config.svelte';

type EditableGroup = GroupConfig & {
  world_limits_type?: WorldLimitsType; end_eff?: EndEffector
};

  // --- 1. Props (Svelte 5 Runes) ---
  let { 
    item, 
    editMode = false, 
    onSave, 
    onCancel, 
    onEdit,
    onBack
  }: {
    item: GroupConfig;
    editMode?: boolean;
    onSave: (data: GroupConfig) => void;
    onCancel: () => void;
    onEdit: () => void;
    onBack: () => void;
  } = $props();

  // --- 2. Local State for Editing ---
  // Variables $state must be defined before being used in any functions or effects
  let editingGroup = $state<EditableGroup | null>(null);
  let originalGroup = $state<EditableGroup | null>(null);
  
  // Derived group that's never null - fallback to item when not editing
  let group = $derived(editingGroup || item);
  const configuredAxes = $derived(config.configuration()?.axes ?? []);

  // Check if there are unsaved changes
  const hasChanges = $derived.by(() => {
    if (!editingGroup || !originalGroup) return false; 
   try {
    return JSON.stringify(editingGroup) !== JSON.stringify(originalGroup);
    } catch (error) {
      return false;
    }
  });
  
  // --- 3. Effects ---
  // Initialize editing state when item changes
  $effect(() => {
    if (!item) return;
    try {
     
      const clone = JSON.parse(JSON.stringify(item));

      if (clone.blending === undefined) {
        clone.blending = null;
      }
      
      if (!clone.axs_idx_vec) clone.axs_idx_vec = [];

      // FIX: guarantee end_eff.type is always one of the two canonical
      // values. Previously this only handled a completely missing end_eff
      // ({ type: "Suction" }) but did nothing if end_eff existed with an
      // empty/invalid/mis-cased type (e.g. {} or { type: "suction" }),
      // which is what was reaching validateEndEffector() and throwing
      // 'end_eff.type must be either "Suction" or "Gripper"'.
      const validTypes = ["Suction", "Gripper"];
      const currentType = clone.end_eff?.type;
      const matchedType = validTypes.find(
        (t) => typeof currentType === "string" && currentType.toLowerCase() === t.toLowerCase()
      );
      clone.end_eff = {
        ...clone.end_eff,
        type: matchedType ?? "Suction",
        engage: clone.end_eff?.engage ?? { axs_idx: 0, bit_off: 0, delay: 0 }
      };
      clone.world_type ??= "XYZ";

      editingGroup = clone;
      originalGroup = JSON.parse(JSON.stringify(clone));
    } catch (error) {
       console.error("Error initializing group config:", error);
    }
  });
  
  // --- 4. Functions ---

  //the function private for add and delete Joint
  function addJoint() {
    if (!isSerialDHGroup(editingGroup)) return;
    const dh = editingGroup.group_type.SerialDH;

    dh.theta = [...dh.theta, 0];
    dh.d = [...dh.d, 0];
    dh.a = [...dh.a, 0];
    dh.alpha = [...dh.alpha, 0];
    dh.joint_type = [...dh.joint_type, 'Revolute'];
  }

  function removeJoint() {
      if (!editingGroup || !editingGroup.group_type || !('SerialDH' in editingGroup.group_type)) return;
      
      const dh = editingGroup.group_type.SerialDH;
      
      if (dh.theta.length <= 1) return;

      dh.theta = dh.theta.slice(0, -1);
      dh.d = dh.d.slice(0, -1);
      dh.a = dh.a.slice(0, -1);
      dh.alpha = dh.alpha.slice(0, -1);
      dh.joint_type = dh.joint_type.slice(0, -1);
  }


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
    const cleanData = JSON.parse(JSON.stringify(editingGroup));
    
    // 1. clean and ensure strict typing for serialDH
    if (isSerialDHGroup(editingGroup)) {
      const dh = editingGroup.group_type.SerialDH;
      
      cleanData.group_type = {
        SerialDH: {
          theta: dh.theta?.map((v: any) => Number(v) || 0) || [],
          a: dh.a?.map((v: any) => Number(v) || 0) || [],
          d: dh.d?.map((v: any) => Number(v) || 0) || [],
          alpha: dh.alpha?.map((v: any) => Number(v) || 0) || [],
          joint_type: dh.joint_type || [],
        }
      };

        // Ensure strict typing for Delta and Gantry
      } else if (isDeltaGroup(editingGroup)) {
        cleanData.group_type = {
          Delta: cleanData.group_type.Delta
        };
      } 
      // Ensure strict typing for Gantry
      else if (isGantryGroup(editingGroup)) {
        cleanData.group_type = {
          Gantry: cleanData.group_type.Gantry
        };
      }

      // 2. Fix issues for cameras and axis indices
      cleanData.cameras = Array.isArray(cleanData.cameras) ? cleanData.cameras : [];
      cleanData.axs_idx_vec = Array.isArray(cleanData.axs_idx_vec) ? cleanData.axs_idx_vec : [];

      // Send clean data
      onSave(cleanData);
    }
  } 

  // Handle cancel action
  function handleCancel(): void {
    resetGroupConfig();
    onCancel();
  }
 
  // Helper function to determine if a group is Delta type
function isDeltaGroup(group: GroupConfig | null): group is GroupConfig & { group_type: { Delta: DeltaType } }
  {
  return !!(group?.group_type && 'Delta' in group.group_type);
}
  
  // Helper function to determine if a group is Gantry type
  function isGantryGroup(
  group: GroupConfig | null
): group is GroupConfig & {
  group_type: { Gantry: GantryType }
} {
  return !!(group?.group_type && 'Gantry' in group.group_type);
}

  // Helper funcion to determine if a group is SerialDH type
  function isSerialDHGroup(group: GroupConfig | null): group is GroupConfig & { group_type: { SerialDH: SerialDHType } } {
    return !!(group?.group_type && 'SerialDH' in group.group_type);
  }
  
  // Helper function to determine if a group has cylindrical limits
  function hasCylindricalLimits(group: GroupConfig | null ): group is GroupConfig & { world_limits_type: { CylindricalZ: CylindricalZ}
} { 
  return !!(group?.world_limits_type && 'CylindricalZ' in group.world_limits_type);
}
  
  // Helper function to determine if a group has cuboid limits
  function hasCuboidLimits(group: GroupConfig | null): group is GroupConfig & { world_limits_type: { Cuboid: Cuboid } } {
    return !!(group?.world_limits_type && 'Cuboid' in group.world_limits_type);
  }

  // Function to switch the group type
  function switchGroupType(type: 'Delta' | 'Gantry' | 'SerialDH'): void {
    if (!editingGroup) return;
     
// A simple warning to prevent accidental changes
    const confirmChange = confirm(`Are you sure you want to change robot type to ${type}? Current parameters will be reset.`);
  if (!confirmChange) return;

    if (type === 'Delta') {
      editingGroup.model_name = 'Adeeb-D1000Z';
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
      editingGroup.model_name = undefined;
      editingGroup.group_type = {
        Gantry: {
          x_len: 500.0,
          y_len: 500.0,
          z_len: 300.0,
          spindle_axis_idx: undefined
        }
      };
    } else if (type === 'SerialDH') {
      const numJoints = 7;
      editingGroup.model_name = 'KUKA-LBR-iiwa-14-R820';
  
    editingGroup.group_type = {
        SerialDH: {
          theta: Array(numJoints).fill(0),
          a: Array(numJoints).fill(0),
          d: Array(numJoints).fill(0),
          alpha: Array(numJoints).fill(0),
          joint_type: Array(numJoints).fill('Revolute')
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

          <!-- World Coordinate System -->
          <div class="grid gap-2">
            <Label>World Coordinate System:</Label>
            <select
              bind:value={editingGroup.world_type}
              disabled={!editMode}
              class="border rounded px-3 py-2"
            >
              <option value="XYZ">XYZ</option>
              <option value="XYZRz">XYZRz</option>
              <option value="XYZRxyz">XYZRxyz</option>
            </select>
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

<!-- End-Effector selector -->
<Separator />

<div class="flex justify-between items-center">
  <h3 class="text-lg font-medium">End-Effector</h3>

  {#if editMode && editingGroup}
    <div class="flex gap-2">
      <Button
        size="sm"
        variant={editingGroup.end_eff?.type === 'Suction' ? 'default' : 'outline'}
        onclick={() => {
          if (editingGroup) {
            const engage = editingGroup.end_eff?.engage ?? { axs_idx: 0, bit_off: 0, delay: 0 };
            editingGroup.end_eff = {
              ...editingGroup.end_eff,
              type: 'Suction',
              engage
            };
          }
        }}
      >
        Suction
      </Button>

      <Button
        size="sm"
        variant={editingGroup.end_eff?.type === 'Gripper' ? 'default' : 'outline'}
        onclick={() => {
          if (editingGroup) {
            const engage = editingGroup.end_eff?.engage ?? { axs_idx: 0, bit_off: 0, delay: 0 };
            editingGroup.end_eff = {
              ...editingGroup.end_eff,
              type: 'Gripper',
              engage
            };
          }
        }}
      >
        Gripper
      </Button>
    </div>
  {:else}
    <div class="text-sm text-muted-foreground">
      {editingGroup?.end_eff?.type ?? "Suction"}
    </div>
  {/if}
</div>

<!-- End-Effector Signals -->
<Separator />
<div class="grid gap-4">
  <h3 class="text-lg font-medium">End-Effector Signals</h3>

  {#if editingGroup?.end_eff}
    <div class="grid gap-4">
      <h4 class="text-sm font-medium">Engage</h4>
      <div class="grid grid-cols-3 gap-3">
        <div class="grid gap-2">
          <Label>Axis Index</Label>
          <Input type="number" bind:value={editingGroup.end_eff.engage.axs_idx} disabled={!editMode} />
        </div>
        <div class="grid gap-2">
          <Label>Bit Offset</Label>
          <Input type="number" bind:value={editingGroup.end_eff.engage.bit_off} disabled={!editMode} />
        </div>
        <div class="grid gap-2">
          <Label>Delay (s)</Label>
          <Input type="number" step="0.01" bind:value={editingGroup.end_eff.engage.delay} disabled={!editMode} />
        </div>
      </div>

      <h4 class="text-sm font-medium">Eject</h4>
      {#if editingGroup.end_eff.eject}
        <div class="grid grid-cols-3 gap-3">
          <div class="grid gap-2">
            <Label>Axis Index</Label>
            <Input type="number" bind:value={editingGroup.end_eff.eject.axs_idx} disabled={!editMode} />
          </div>
          <div class="grid gap-2">
            <Label>Bit Offset</Label>
            <Input type="number" bind:value={editingGroup.end_eff.eject.bit_off} disabled={!editMode} />
          </div>
          <div class="grid gap-2">
            <Label>Delay (s)</Label>
            <Input type="number" step="0.01" bind:value={editingGroup.end_eff.eject.delay} disabled={!editMode} />
          </div>
        </div>
      {:else if editMode}
        <Button
          size="sm"
          variant="outline"
          onclick={() => {
            if (editingGroup?.end_eff) {
              editingGroup.end_eff.eject = { axs_idx: 0, bit_off: 0, delay: 0 };
            }
          }}
        >
          Add Eject Signal
        </Button>
      {/if}
    </div>
  {/if}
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
              <div class="grid gap-2">
                <Label>Spindle Axis (optional):</Label>
                <select
                  class="h-9 rounded-md border border-input bg-background px-3 text-sm"
                  disabled={!editMode}
                  value={editingGroup.group_type.Gantry.spindle_axis_idx === undefined ? '' : String(editingGroup.group_type.Gantry.spindle_axis_idx)}
                  onchange={(event) => {
                    const value = event.currentTarget.value;
                    const group = editingGroup;
                    if (!group || !('Gantry' in group.group_type)) return;
                    group.group_type.Gantry.spindle_axis_idx = value === '' ? undefined : Number(value);
                  }}
                >
                  <option value="">None</option>
                  {#each configuredAxes as _axis, axisIndex}
                    {#if editingGroup.axs_idx_vec.includes(axisIndex)}
                      <option value={String(axisIndex)}>Axis {axisIndex}</option>
                    {/if}
                  {/each}
                </select>
              </div>
            </div>
          </div>
        {/if}
      </div>
  {/if}
</div>

<!-- SerialDH Parameters -->
{#if editingGroup && isSerialDHGroup(editingGroup) && editingGroup.group_type && 'SerialDH' in editingGroup.group_type}
  {@const dh = editingGroup.group_type.SerialDH}
  
  <div class="flex justify-end mb-4 space-x-2">
      <Button 
        size="sm" 
        onclick={addJoint} 
        disabled={!editMode}
      >
          Add Joint
      </Button>
       <Button 
        size="sm" 
        variant="destructive"
        onclick={removeJoint} 
        disabled={!editMode || dh.theta.length <= 1}
      >
          Remove Joint
      </Button>
  </div>
    <div class="border p-4 rounded-md bg-gray-50/50">
      <div class="grid grid-cols-1 md:grid-cols-5 gap-6">

        <div class="flex flex-col gap-2">
          <Label class="text-center font-bold text-gray-700 mb-1 ml-18">Theta(°)</Label>
          {#each dh.theta as _, i}
            <div class="flex items-center gap-2">
              <span class="text-sm font-bold text-gray-700 w-16 pt-0 text-center">Joint {i}</span>
              <Input 
                class="rounded-md border-gray-300 flex-4"
                type="number"
                bind:value={editingGroup.group_type.SerialDH.theta[i]} 
                disabled={!editMode}
                step="any"
              />
            </div>
          {/each}
        </div>

        <div class="flex flex-col gap-2">
          <Label class="text-center font-bold text-gray-700 mb-1">a (mm)</Label>
          {#each dh.a as _, i}
            <div class="flex items-center gap-2">
              <span class="text-sm font-mono text-gray-400 w-6 pt-1 md:hidden text-center">Joint {i}</span>
              <Input 
                type="number"
                bind:value={editingGroup.group_type.SerialDH.a[i]} 
                disabled={!editMode}
                step="any"
              />
            </div>
          {/each}
        </div>

        <div class="flex flex-col gap-2">
          <Label class="text-center font-bold text-gray-700 mb-1">d (Offset)</Label>
          {#each dh.d as _, i}
            <div class="flex items-center gap-2">
              <span class="text-sm font-mono text-gray-400 w-6 pt-1 md:hidden text-center">Joint {i}</span>
              <Input 
                type="number"
                bind:value={editingGroup.group_type.SerialDH.d[i]} 
                disabled={!editMode}
                step="any"
              />
            </div>
          {/each}
        </div>

        <div class="flex flex-col gap-2">
          <Label class="text-center font-bold text-gray-700 mb-1">Alpha (degrees)</Label>
          {#each dh.alpha as _, i}
            <div class="flex items-center gap-2">
              <span class="text-sm font-mono text-gray-400 w-6 pt-1 md:hidden text-center">Joint {i}</span>
              <Input 
                type="number"
                bind:value={editingGroup.group_type.SerialDH.alpha[i]} 
                disabled={!editMode}
                step="any"
              />
            </div>
          {/each}
        </div>

        <div class="flex flex-col gap-2">
          <Label class="text-center font-bold text-gray-700 mb-1">Type</Label>
          {#each dh.joint_type as _, i}
            <div class="flex items-center gap-1 h-9">
              <span class="text-sm font-mono text-gray-400 w-6 pt-1 md:hidden text-center">Joint {i}</span>
            <select 
          bind:value={editingGroup.group_type.SerialDH.joint_type[i]} 
          disabled={!editMode}
          class="h-9 w-28 rounded-md border border-input bg-background px-1 py-0 text-[14px] focus:ring-1 focus:ring-ring disabled:opacity-50 cursor-pointer"
        >
          <option value="Revolute">Revolute</option>
          <option value="Prismatic">Prismatic</option>
        </select>
      </div>
    {/each}
  </div>

      </div>
    </div>

    <div class="grid gap-2 mt-4">
      <Label for="model-name">Model Name:</Label>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <select
          id="model-name"
          class="border rounded px-3 py-2"
          bind:value={editingGroup.model_name}
          disabled={!editMode}
        >
          <option value={undefined}>No model</option>
          <option value="Adeeb-D1000Z">Adeeb-D1000Z</option>
          <option value="KUKA-LBR-iiwa-14-R820">KUKA-LBR-iiwa-14-R820</option>
        </select>
        <Input
          type="text"
          placeholder="Custom model/folder name"
          bind:value={editingGroup.model_name}
          disabled={!editMode}
        />
      </div>
    </div>
  {/if}
  <!-- Header with Edit/Save/Cancel buttons -->
  <div class="sticky bottom-0 z-20 -mx-1 flex justify-between items-center border-t bg-background/95 px-1 py-2 backdrop-blur">
    <div class="flex items-center gap-2">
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
          variant="destructive"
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
      <Button size="sm" variant="outline" onclick={onBack}>Back to list</Button>
    </div>
  </div>
