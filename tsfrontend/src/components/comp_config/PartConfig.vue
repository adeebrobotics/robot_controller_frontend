<script setup lang="ts">
import InputNumber from 'primevue/inputnumber';
import SelectButton from 'primevue/selectbutton';
import type { Part } from '@/stores/controller';
import CompActionButtons from '@/components/comp_config/CompActionButtons.vue';

// TODO it might be better to use an actual type for this instead of a string.
//     We need to update the controller store to match.
const labelOptions = [
  { label: 'None', value: ''},
  { label: 'Alphabetic', value: 'alphabetic' },
  { label: 'Alphanumeric', value: 'alphanumeric' },
  { label: 'Text', value: 'text' }
];

const props = defineProps<{
  config: Part,
  editEnabled: boolean,
  newConfig: boolean,
}>();

const emit = defineEmits<{
  (e: 'update'): void;
  (e: 'cancel'): void;
  (e: 'create'): void;
}>();

const update = () => {
  // call controller update method?
}

</script>

<template>
    <div class="part border m-2 p-4">
        <div class="form-grid">
            <div class="form-group">
                <label for="part-width">Width (mm): </label>
                <InputNumber 
                    v-model.number="config.width" 
                    id="part-width" 
                    mode="decimal" 
                    :step="0.1" 
                    :disabled="!editEnabled" 
                />
            </div>
            <div class="form-group">
                <label for="part-length">Length (mm): </label>
                <InputNumber 
                    v-model.number="config.length" 
                    id="part-length" 
                    mode="decimal" 
                    :step="0.1" 
                    :disabled="!editEnabled" 
                />
            </div>
            <div class="form-group">
                <label for="part-height">Height (mm): </label>
                <InputNumber 
                    v-model.number="config.height" 
                    id="part-height" 
                    mode="decimal" 
                    :step="0.1" 
                    :disabled="!editEnabled" 
                />
            </div>
            <div class="form-group">
                <label for="part-mass">Mass (Kg): </label>
                <InputNumber 
                    v-model.number="config.mass" 
                    id="part-mass" 
                    mode="decimal" 
                    :step="0.001" 
                    :disabled="!editEnabled" 
                />
            </div>
            <div class="form-group">
                <label for="part-inertia_zz">Inertia Zz (Kg.mm<sup>2</sup>): </label>
                <InputNumber 
                    v-model.number="config.inertia_zz" 
                    id="part-inertia_zz" 
                    mode="decimal" 
                    :step="0.1" 
                    :disabled="!editEnabled" 
                />
            </div>
            <div class="form-group">
                <label for="part-label">Label: </label>
                <SelectButton 
                    v-model="config.label" 
                    :options="labelOptions" 
                    id="part-label" 
                    optionLabel="label" 
                    optionValue="value" 
                    :disabled="!editEnabled" 
                />
            </div>
            <div class="form-group">
                <label for="part-max_linear_error">Max Linear Error (%): </label>
                <InputNumber 
                    v-model.number="config.max_linear_error" 
                    id="part-max_linear_error" 
                    mode="decimal" 
                    :step="0.1" 
                    :disabled="!editEnabled" 
                />
            </div>
        </div>
        <CompActionButtons :editEnabled="editEnabled" :newConfig="newConfig" 
          @update="update" @cancel="$emit('cancel')" @create="$emit('create')" />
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
