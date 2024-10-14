<script setup lang="ts">
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import type { Camera } from '@/stores/controller';
import CompActionButtons from '@/components/comp_config/CompActionButtons.vue'; // Import action buttons


const props = defineProps<{ 
  config: Camera, 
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
    <div class="camera border m-2 p-4">
      <div class="form-grid">
        <div class="form-group">
          <label for="camera-id">ID: </label>
          <InputText v-model="config.id" id="camera-id" :disabled="!editEnabled" /> 
        </div>
        <div class="form-group">
          <label for="camera-exposure_time">Exposure Time (μs): </label>
          <InputNumber v-model.number="config.exposure_time" id="camera-exposure_time" mode="decimal" :disabled="!editEnabled" /> 
        </div>
        <div class="form-group">
          <label for="camera-pixel_size">Pixel Size (μm): </label>
          <InputNumber v-model.number="config.pixel_size" id="camera-pixel_size" mode="decimal" :step="0.01" :disabled="!editEnabled" /> 
        </div>
        <div class="form-group">
          <label for="camera-focal_length">Focal Length (mm): </label>
          <InputNumber v-model.number="config.focal_length" id="camera-focal_length" mode="decimal" :step="0.1" :disabled="!editEnabled" /> 
        </div>
        <div class="form-group">
          <label for="camera-pos">Position: </label>
          <InputText v-model="config.pos" id="camera-pos" :disabled="!editEnabled" /> 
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
