<script setup lang="ts">
import { ref, defineProps, computed } from 'vue';
import InputNumber from 'primevue/inputnumber';
import InputText from 'primevue/inputtext';
import type { GroupType, DeltaType, GantryType } from '@/stores/controller';

const props = defineProps<{
  groupType: GroupType;
  editEnabled: boolean;
  onUpdate: (newGroupType: GroupType) => void;
}>();

// TODO: probably don't need a separate var for this?
const cfgGTName = computed(() => {
    if ('Delta' in props.groupType) { return 'Delta'; }
    else if ('Gantry' in props.groupType) { return 'Gantry'; }
    else { return null; }
});

const cfgGTDelta: DeltaType | null = computed(() => {
    if ('Delta' in props.groupType) { return props.groupType.Delta; }
    else { return null; }
});

const cfgGTGantry: GantryType| null = computed(() => {
    if ('Gantry' in props.groupType) { return props.groupType.Gantry; }
    else { return null; }
});

</script>

<template>
    <div class="form-gtype-delta" v-if="cfgGTDelta">
    <div class="grid grid-cols-2 gap-2">
    <div class="form-group">
        <label for="group-base_radius">Base Radius (mm): </label>
        <InputNumber v-model.number="cfgGTDelta.base_radius" id="group-base_radius" mode="decimal" :step="0.1" :disabled="!editEnabled" />
    </div>
    <div class="form-group">
        <label for="group-base_offset">Base Offset (mm): </label>
        <InputNumber v-model.number="cfgGTDelta.base_offset" id="group-base_offset" mode="decimal" :step="0.1" :disabled="!editEnabled" />
    </div>
    <div class="form-group">
        <label for="group-upper_arm_length">Upper Arm Length (mm): </label>
        <InputNumber v-model.number="cfgGTDelta.upper_arm_length" id="group-upper_arm_length" mode="decimal" :step="0.1" :disabled="!editEnabled" />
    </div>
    <div class="form-group">
        <label for="group-lower_arm_length">Lower Arm Length (mm): </label>
        <InputNumber v-model.number="cfgGTDelta.lower_arm_length" id="group-lower_arm_length" mode="decimal" :step="0.1" :disabled="!editEnabled" />
    </div>
    <div class="form-group">
        <label for="group-platform_offset">Platform Offset (mm): </label>
        <InputNumber v-model.number="cfgGTDelta.platform_offset" id="group-platform_offset" mode="decimal" :step="0.1" :disabled="!editEnabled" />
    </div>
    <div class="form-group">
        <label for="group-platform_radius">Platform Radius (mm): </label>
        <InputNumber v-model.number="cfgGTDelta.platform_radius" id="group-platform_radius" mode="decimal" :step="0.1" :disabled="!editEnabled" />
    </div>
    <div class="form-group">
        <label for="group-motor_angles">Motor Angles (deg): </label>
        <InputText v-model="cfgGTDelta.motor_angles" id="group-motor_angles" :disabled="!editEnabled" />
    </div>
    <div class="form-group">
        <label for="group-upper_arm_mass">Upper Arm Mass (kg): </label>
        <InputNumber v-model.number="cfgGTDelta.upper_arm_mass" id="group-upper_arm_mass" mode="decimal" :step="0.1" :disabled="!editEnabled" />
    </div>
    <div class="form-group">
        <label for="group-lower_arm_mass">Lower Arm Mass (kg): </label>
        <InputNumber v-model.number="cfgGTDelta.lower_arm_mass" id="group-lower_arm_mass" mode="decimal" :step="0.1" :disabled="!editEnabled" />
    </div>
    <div class="form-group">
        <label for="group-lower_plate_mass">Lower Plate Mass (kg): </label>
        <InputNumber v-model.number="cfgGTDelta.lower_plate_mass" id="group-lower_plate_mass" mode="decimal" :step="0.1" :disabled="!editEnabled" />
    </div>
    <div class="form-group">
        <label for="group-upper_arm_cm_radius">Upper Arm CM Radius (mm): </label>
            <InputNumber v-model.number="cfgGTDelta.upper_arm_cm_radius" id="group-upper_arm_cm_radius" mode="decimal" :step="0.1" :disabled="!editEnabled" />
        </div>
    </div>
    </div>
    <div class="form-gtype-gantry" v-else-if="cfgGTGantry">
        <!-- TODO: add gantry form here -->
    </div>
</template>

<style scoped>
.form-group {
  display: flex;
  flex-direction: column; /* Stack label and input vertically */
}
</style>

