

<script setup lang="ts">
import { ref } from 'vue';
import InputNumber from 'primevue/inputnumber'; // Import PrimeVue InputNumber component
import SelectButton from 'primevue/selectbutton'; // Import PrimeVue SelectButton component

const shownPartInfo = ref({
  id: null,
  width: 0,
  length: 0,
  height: 0,
  mass: 0,
  inertia_zz: 0,
  label: null,
  max_linear_error: 0,
});

// TODO it might be better to use an actual type for this instead of a string.
//     We need to update the controller store to match.
const labelOptions = [
  { label: 'None', value: ''},
  { label: 'Alphabetic', value: 'alphabetic' },
  { label: 'Alphanumeric', value: 'alphanumeric' },
  { label: 'Text', value: 'text' }
];

</script>

<template>
    <div class="part border m-2 p-4">
        <div class="form-grid">
        <div class="form-group">
            <label for="part-width">Width (mm): </label>
            <InputNumber v-model.number="shownPartInfo.width" id="part-width" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
            <label for="part-length">Length (mm): </label>
            <InputNumber v-model.number="shownPartInfo.length" id="part-length" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
            <label for="part-height">Height (mm): </label>
            <InputNumber v-model.number="shownPartInfo.height" id="part-height" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
            <label for="part-mass">Mass (Kg): </label>
            <InputNumber v-model.number="shownPartInfo.mass" id="part-mass" mode="decimal" :step="0.001" />
        </div>
        <div class="form-group">
            <label for="part-inertia_zz">Inertia Zz (Kg.mm<sup>2</sup>): </label>
            <InputNumber v-model.number="shownPartInfo.inertia_zz" id="part-inertia_zz" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
            <label for="part-label">Label: </label>
            <SelectButton v-model="shownPartInfo.label" :options="labelOptions" id="part-label" 
            optionLabel="label" optionValue="value" />
        </div>
        <div class="form-group">
            <label for="part-max_linear_error">Max Linear Error (%): </label>
            <InputNumber v-model.number="shownPartInfo.max_linear_error" id="part-max_linear_error" mode="decimal" :step="0.1" />
        </div>
        </div>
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