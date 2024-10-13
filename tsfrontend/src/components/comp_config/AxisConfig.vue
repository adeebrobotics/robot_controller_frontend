<script setup lang="ts">
import { ref } from 'vue';
import InputNumber from 'primevue/inputnumber';
import Select from 'primevue/select';

const axisInfo = ref({
  enco_offst: 0,
  gear_ratio: 1,
  direction: 'straight',
  network_idx: 0
});

const directionOptions = [
  { label: 'Straight', value: 'straight' },
  { label: 'Reverse', value: 'reverse' }
];

const props = defineProps<{
  config: Axis
}>();

</script>

<template>
  <div class="axis border m-2 p-4">
    <div class="form-grid">
        <div class="form-group">
          <label>Encoder Offset:</label>
          <InputNumber v-model="config.enco_offst" mode="decimal" :step="1" />
        </div>
        <div class="form-group">
          <label>Gear Ratio:</label>
          <InputNumber v-model="config.gear_ratio" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label>Direction:</label>
          <Select v-model="config.direction" :options="directionOptions" optionLabel="label" optionValue="value" />
        </div>
        <div class="form-group">
          <label>Network Index:</label>
          <InputNumber v-model="config.network_idx" mode="decimal" :step="1" />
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
