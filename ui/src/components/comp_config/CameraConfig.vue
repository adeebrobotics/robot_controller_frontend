<script setup lang="ts">
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import type { Camera } from '@/stores/controller';
import { useControllerStore } from '@/stores/useControllerStore';
import CompActionButtons from '@/components/comp_config/CompActionButtons.vue'; 
import { ref, watch, onMounted } from 'vue';
import { sample_components } from '@/stores/controller'; 
import { useToast } from 'primevue/usetoast'; // Added import for toast
import PositionInput from '@/components/comp_config/tiny/PositionInput.vue';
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
  (e: 'error'): void;
}>();

const controller = useControllerStore();
const toast = useToast();

const cfg = ref<Camera>(props.newConfig ? { ...sample_components.camera } : { ...props.config }); // Initialize with sample or existing config
var savedCfg: Camera = { ...cfg.value };

// Watch for changes in the config prop
watch(() => props.config, (newVal) => {
  savedCfg = newVal;
  cfg.value = newVal; 
});

const create = async () => {
  try {
    const created: boolean = await controller.createCamera(cfg.value);
    if (created) {
      emit('created');
      toast.add({ severity: 'success', summary: 'Success', detail: 'Camera configuration created successfully', life: 3000 });
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to create camera configuration', life: 3000 });
    }
  } catch (error) {
    console.error("Error creating camera configuration:", error);
    toast.add({ severity: 'error', summary: 'Connection Error', detail: 'Could not connect to the server or server not initialized.', life: 3000 });
  }
};

// Function to handle updates (if needed)
const update = async () => {
  try {
    const updateSuccess = await controller.updateCamera(props.compIdx, cfg.value); // Updated to include compIdx
    if (updateSuccess) {
      savedCfg = cfg.value;
      toast.add({ severity: 'success', summary: 'Success', detail: 'Camera configuration updated successfully', life: 3000 });
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to update camera configuration', life: 3000 });
    }
    emit('updated'); // Emit the update event
  } catch (error) {
    emit('error')
    console.error("Error updating camera configuration:", error);
    toast.add({ severity: 'error', summary: 'Connection Error', detail: 'Could not connect to the server or server not initialized.', life: 3000 });
  }
};

const cancel = () => {
  if (savedCfg != null) { cfg.value = savedCfg; }
  emit('cancel');
}

onMounted(() => {
  cfg.value = props.newConfig ? sample_components.camera : props.config;
});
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
          <!-- <InputText v-model="cfg.pos" id="camera-pos" :disabled="!editEnabled" />  -->
          <PositionInput :coordinates="cfg.pos" :editEnabled="editEnabled" />
        </div>
      </div>
      <CompActionButtons :editEnabled="editEnabled" :newConfig="props.newConfig" 
        @update="update" @cancel="cancel" @create="create" /> 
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
