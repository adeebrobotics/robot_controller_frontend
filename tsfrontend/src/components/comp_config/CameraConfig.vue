<script setup lang="ts">
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import type { Camera } from '@/stores/controller';


const props = defineProps<{ config: Camera }>();

</script>

<template>
    <div class="camera border m-2 p-4">
      <div class="form-grid">
        <div class="form-group">
          <label for="camera-id">ID: </label>
          <InputText v-model="config.id" id="camera-id" />
        </div>
        <div class="form-group">
          <label for="camera-exposure_time">Exposure Time (μs): </label>
          <InputNumber v-model.number="config.exposure_time" id="camera-exposure_time" mode="decimal" />
        </div>
        <div class="form-group">
          <label for="camera-pixel_size">Pixel Size (μm): </label>
          <InputNumber v-model.number="config.pixel_size" id="camera-pixel_size" mode="decimal" :step="0.01" />
        </div>
        <div class="form-group">
          <label for="camera-focal_length">Focal Length (mm): </label>
          <InputNumber v-model.number="config.focal_length" id="camera-focal_length" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label for="camera-pos">Position: </label>
          <InputText v-model="config.pos" id="camera-pos" />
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