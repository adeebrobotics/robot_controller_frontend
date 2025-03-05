<script setup lang="ts">
import { defineProps, computed } from 'vue';
import InputNumber from 'primevue/inputnumber';
import InputText from 'primevue/inputtext';
import Chips from 'primevue/chips';
import type { DeltaType } from '@/stores/controller';

const props = defineProps<{
  deltaConfig: DeltaType;
  editEnabled: boolean;
}>();

const motorAngles = computed({
  get: () => {
    return Array.isArray(props.deltaConfig.motor_angles) 
      ? props.deltaConfig.motor_angles.map(String)
      : [];
  },
  set: (values: string[]) => {
    props.deltaConfig.motor_angles = values
      .map(v => parseFloat(v))
      .filter(n => !isNaN(n));
  }
});

</script>

<template>
  <div class="form-gtype-delta">
    <div class="grid grid-cols-2 gap-2">
      <div class="form-group">
        <label for="group-base_radius">Base Radius (mm): </label>
        <InputNumber v-model.number="deltaConfig.base_radius" id="group-base_radius" mode="decimal" :step="0.1" :disabled="!editEnabled" />
      </div>
      <div class="form-group">
        <label for="group-base_offset">Base Offset (mm): </label>
        <InputNumber v-model.number="deltaConfig.base_offset" id="group-base_offset" mode="decimal" :step="0.1" :disabled="!editEnabled" />
      </div>
      <div class="form-group">
        <label for="group-upper_arm_length">Upper Arm Length (mm): </label>
        <InputNumber v-model.number="deltaConfig.upper_arm_length" id="group-upper_arm_length" mode="decimal" :step="0.1" :disabled="!editEnabled" />
      </div>
      <div class="form-group">
        <label for="group-lower_arm_length">Lower Arm Length (mm): </label>
        <InputNumber v-model.number="deltaConfig.lower_arm_length" id="group-lower_arm_length" mode="decimal" :step="0.1" :disabled="!editEnabled" />
      </div>
      <div class="form-group">
        <label for="group-platform_offset">Platform Offset (mm): </label>
        <InputNumber v-model.number="deltaConfig.platform_offset" id="group-platform_offset" mode="decimal" :step="0.1" :disabled="!editEnabled" />
      </div>
      <div class="form-group">
        <label for="group-platform_radius">Platform Radius (mm): </label>
        <InputNumber v-model.number="deltaConfig.platform_radius" id="group-platform_radius" mode="decimal" :step="0.1" :disabled="!editEnabled" />
      </div>
      <div class="form-group">
        <label for="group-motor_angles">Motor Angles (deg): </label>
        <Chips
          v-model="motorAngles"
          :disabled="!editEnabled"
          :placeholder="editEnabled ? 'Enter angle and press enter': ''"
          :add-on-blur="true"
          separator=","
          :allow-duplicate="false"
          @keydown="(e) => { if (!/[\d.-]/.test(e.key) && !['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter'].includes(e.key)) e.preventDefault() }"
        />
      </div>
      <div class="form-group">
        <label for="group-upper_arm_mass">Upper Arm Mass (kg): </label>
        <InputNumber v-model.number="deltaConfig.upper_arm_mass" id="group-upper_arm_mass" mode="decimal" :step="0.1" :disabled="!editEnabled" />
      </div>
      <div class="form-group">
        <label for="group-lower_arm_mass">Lower Arm Mass (kg): </label>
        <InputNumber v-model.number="deltaConfig.lower_arm_mass" id="group-lower_arm_mass" mode="decimal" :step="0.1" :disabled="!editEnabled" />
      </div>
      <div class="form-group">
        <label for="group-lower_plate_mass">Lower Plate Mass (kg): </label>
        <InputNumber v-model.number="deltaConfig.lower_plate_mass" id="group-lower_plate_mass" mode="decimal" :step="0.1" :disabled="!editEnabled" />
      </div>
      <div class="form-group">
        <label for="group-upper_arm_cm_radius">Upper Arm CM Radius (mm): </label>
        <InputNumber v-model.number="deltaConfig.upper_arm_cm_radius" id="group-upper_arm_cm_radius" mode="decimal" :step="0.1" :disabled="!editEnabled" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.form-group {
  display: flex;
  flex-direction: column; /* Stack label and input vertically */
}
</style>
