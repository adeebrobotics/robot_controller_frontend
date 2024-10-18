<script setup lang="ts">
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import type { Camera } from '@/stores/controller';
import { useControllerStore } from '@/stores/useControllerStore';
import CompActionButtons from '@/components/comp_config/CompActionButtons.vue'; 
import { ref, watch } from 'vue';
import { sample_components } from '@/stores/controller'; 

const props = defineProps<{ 
  config: Camera, 
  editEnabled: boolean, 
  newConfig: boolean,
  compIdx: number, // Added compIdx for index
}>();

const emit = defineEmits<{
  (e: 'updated'): void;
  (e: 'cancel'): void;
  (e: 'created'): void;
}>();

const controller = useControllerStore();

const cfg = ref<Camera>(props.newConfig ? { ...sample_components.camera } : { ...props.config }); // Initialize with sample or existing config
var savedCfg: Camera = { ...cfg.value };

// Watch for changes in the config prop
watch(() => props.config, (newVal) => {
  if (!props.newConfig) {
    cfg.value = newVal; // Update local state if not creating a new config
  }
});

const create = async () => {
  const created: boolean = await controller.createCamera(cfg.value);
  if (created) { emit('created'); }
};

// Function to handle updates (if needed)
const update = async () => {
  const updateSuccess = await controller.updateCamera(props.compIdx, cfg.value); // Updated to include compIdx
  if (updateSuccess) { savedCfg = cfg.value; }
  emit('updated'); // Emit the update event
};

</script>

<template>
    <div class="camera border m-2 p-4">
      <div class="form-grid">
        <div class="form-group">
          <label for="camera-id">ID: </label>
          <InputText v-model="cfg.id" id="camera-id" :disabled="!editEnabled" /> 
        </div>
        <div class="form-group">
          <label for="camera-exposure_time">Exposure Time (μs): </label>
          <InputNumber v-model.number="cfg.exposure_time" id="camera-exposure_time" mode="decimal" :disabled="!editEnabled" /> 
        </div>
        <div class="form-group">
          <label for="camera-pixel_size">Pixel Size (μm): </label>
          <InputNumber v-model.number="cfg.pixel_size" id="camera-pixel_size" mode="decimal" :step="0.01" :disabled="!editEnabled" /> 
        </div>
        <div class="form-group">
          <label for="camera-focal_length">Focal Length (mm): </label>
          <InputNumber v-model.number="cfg.focal_length" id="camera-focal_length" mode="decimal" :step="0.1" :disabled="!editEnabled" /> 
        </div>
        <div class="form-group">
          <label for="camera-pos">Position: </label>
          <InputText v-model="cfg.pos" id="camera-pos" :disabled="!editEnabled" /> 
        </div>
      </div>
      <CompActionButtons :editEnabled="editEnabled" :newConfig="props.newConfig" 
        @update="update" @cancel="$emit('cancel')" @create="create" /> 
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
