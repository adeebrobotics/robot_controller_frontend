<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import SelectButton from 'primevue/selectbutton';
import type { Group, GroupType, WorldLimitsType } from '@/stores/controller';
import CompActionButtons from '@/components/comp_config/CompActionButtons.vue'; // Import action buttons

// TODO: WARN We need to update the selectOptions to work properly,
//   add default selections, and show all fields on selection.

const emit = defineEmits<{
  (e: 'update'): void;
  (e: 'cancel'): void;
  (e: 'create'): void;
}>();

const groupTypeOptions = [
  { label: 'Delta', value: 'Delta' },
  { label: 'Gantry', value: 'Gantry' }
];

const worldLimitsTypeOptions = [
  { label: 'CylindricalZ', value: 'CylindricalZ' }
  // Add other limit types if needed
];

const props = defineProps<{ 
    config: Group, 
    editEnabled: boolean,
    newConfig: boolean,
}>(); // Added editEnabled prop

const update = () => {
  // call controller update method?
}

</script>

<template>
  <div class="group border m-2 p-4">
    <div class="form-grid">
      <div class="form-group">
        <label for="group-axs_idx_vec">Axes Indices: </label>
        <InputText v-model="config.axs_idx_vec" id="group-axs_idx_vec" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
      </div>
      <div class="form-group">
        <label for="group-joint_pos_min_vec">Joint Position Min: </label>
        <InputText v-model="config.joint_pos_min_vec" id="group-joint_pos_min_vec" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
      </div>
      <div class="form-group">
        <label for="group-joint_pos_max_vec">Joint Position Max: </label>
        <InputText v-model="config.joint_pos_max_vec" id="group-joint_pos_max_vec" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
      </div>
      <div class="form-group">
        <label for="group-pos">Position: </label>
        <InputText v-model="config.pos" id="group-pos" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
      </div>
      <div class="form-group">
        <label for="group-group_type">Group Type: </label>
        <SelectButton v-model="config.group_type" :options="groupTypeOptions" id="group-group_type" 
          optionLabel="label" optionValue="value" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
      </div>
      
      <!-- Delta-specific fields -->
      <template v-if="config.group_type?.type === 'Delta'">
        <div class="form-group">
          <label for="group-base_radius">Base Radius (mm): </label>
          <InputNumber v-model.number="config.group_type.base_radius" id="group-base_radius" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="group-base_offset">Base Offset (mm): </label>
          <InputNumber v-model.number="config.group_type.base_offset" id="group-base_offset" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="group-upper_arm_length">Upper Arm Length (mm): </label>
          <InputNumber v-model.number="config.group_type.upper_arm_length" id="group-upper_arm_length" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="group-lower_arm_length">Lower Arm Length (mm): </label>
          <InputNumber v-model.number="config.group_type.lower_arm_length" id="group-lower_arm_length" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="group-platform_offset">Platform Offset (mm): </label>
          <InputNumber v-model.number="config.group_type.platform_offset" id="group-platform_offset" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="group-platform_radius">Platform Radius (mm): </label>
          <InputNumber v-model.number="config.group_type.platform_radius" id="group-platform_radius" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="group-motor_angles">Motor Angles (deg): </label>
          <InputText v-model="config.group_type.motor_angles" id="group-motor_angles" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="group-upper_arm_mass">Upper Arm Mass (kg): </label>
          <InputNumber v-model.number="config.group_type.upper_arm_mass" id="group-upper_arm_mass" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="group-lower_arm_mass">Lower Arm Mass (kg): </label>
          <InputNumber v-model.number="config.group_type.lower_arm_mass" id="group-lower_arm_mass" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="group-lower_plate_mass">Lower Plate Mass (kg): </label>
          <InputNumber v-model.number="config.group_type.lower_plate_mass" id="group-lower_plate_mass" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="group-upper_arm_cm_radius">Upper Arm CM Radius (mm): </label>
          <InputNumber v-model.number="config.group_type.upper_arm_cm_radius" id="group-upper_arm_cm_radius" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        
      </template>
      <!-- World Limits Type -->
      <div class="form-group">
        <label for="group-world_limits_type">World Limits Type: </label>
        <SelectButton v-model="config.world_limits_type" :options="worldLimitsTypeOptions" id="group-world_limits_type" 
          optionLabel="label" optionValue="value" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
      </div>
      
      <!-- CylindricalZ-specific fields -->
      <template v-if="config.world_limits_type?.type === 'CylindricalZ'">
        <div class="form-group">
          <label for="group-z_min">Z Min (mm): </label>
          <InputNumber v-model.number="config.world_limits_type.z_min" id="group-z_min" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="group-z_max">Z Max (mm): </label>
          <InputNumber v-model.number="config.world_limits_type.z_max" id="group-z_max" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="group-r_xy_max">R XY Max (mm): </label>
          <InputNumber v-model.number="config.world_limits_type.r_xy_max" id="group-r_xy_max" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        
      </template>
    </div>
    <CompActionButtons :editEnabled="editEnabled" :newConfig="newConfig" 
      @update="update" @cancel="$emit('cancel')" @create="$emit('create')" /> <!-- Added action buttons -->
  </div>
</template>

<style scoped>
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr; /* Two columns */
  gap: 10px; /* Space between grid items */
}
.form-group {
  display: flex;
  flex-direction: column; /* Stack label and input vertically */
}
</style>