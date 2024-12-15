<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue';
import InputNumber from 'primevue/inputnumber';
import InputText from 'primevue/inputtext';
import MultiSelect from 'primevue/multiselect';
import type { Conveyor } from '@/stores/controller'; // Assuming you have a Conveyor type defined
import { useControllerStore } from '@/stores/useControllerStore'; // Import the controller store
import CompActionButtons from '@/components/comp_config/CompActionButtons.vue'; // Import action buttons
import { sample_components } from '@/stores/controller'; // Assuming this contains a sample conveyor configuration
import { useToast } from 'primevue/usetoast';
import PositionInput from '@/components/comp_config/tiny/PositionInput.vue';
const controller = useControllerStore(); // Access the controller store
const toast = useToast();

const props = defineProps<{
  config: Conveyor, // Use the appropriate type for the conveyor configuration
  compIdx: number, // Added compIdx for index
  editEnabled: boolean, 
  newConfig: boolean,
}>();

const emit = defineEmits<{
  (e: 'updated'): void;
  (e: 'cancel'): void;
  (e: 'created'): void;
}>();


const cfg = ref<Conveyor>(props.newConfig ? { ...sample_components.conveyor } : { ...props.config }); // Initialize with sample or existing config
var savedCfg: Conveyor = { ...cfg.value };

// Compute available cameras for the multiselect
const cams = computed(() => {
  return controller.controller.cameras.map((_, index) => ({
    value: index,
    label: `Camera ${index}`
  }));
});

// Watch for changes in the config prop
watch(() => props.config, (newVal) => {
  savedCfg = newVal;
  cfg.value = newVal; // Update local state if not creating a new config
});

// Function to handle the creation of a new conveyor
const create = async () => {
  try {
    const created: boolean = await controller.createConveyor(cfg.value);
    if (created) {
      emit('created');
      toast.add({ severity: 'success', summary: 'Success', detail: 'Configuration created successfully', life: 3000 });
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to create configuration', life: 3000 });
    }
  } catch (error) {
    console.error("Error creating configuration:", error);
    toast.add({ severity: 'error', summary: 'Connection Error', detail: 'Could not connect to the server or server not initialized.', life: 3000 });
  }
};

// Function to handle updates (if needed)
const update = async () => {
  try {
    const updateSuccess = await controller.updateConveyor(props.compIdx, cfg.value); // Updated to include compIdx
    if (updateSuccess) {
      savedCfg = cfg.value;
      toast.add({ severity: 'success', summary: 'Success', detail: 'Configuration updated successfully', life: 3000 });
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to update configuration', life: 3000 });
    }
    emit('updated'); // Emit the update event
  } catch (error) {
    console.error("Error updating configuration:", error);
    toast.add({ severity: 'error', summary: 'Connection Error', detail: 'Could not connect to the server or server not initialized.', life: 3000 });
  }
};

const cancel = () => {
  if (savedCfg != null) { cfg.value = savedCfg; }
  emit('cancel');
};

onMounted(() => {
  cfg.value = props.newConfig ? sample_components.conveyor : props.config;
});
</script>

<template>
    <div class="conveyor border m-2 p-4">
      <div class="form-grid">
        <div class="form-group">
          <label for="conveyor-width">Width (mm): </label>
          <InputNumber v-model.number="cfg.width" id="conveyor-width" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="conveyor-length">Length (mm): </label>
          <InputNumber v-model.number="cfg.length" id="conveyor-length" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="conveyor-cam_idx_vec">Camera Indices: </label>
          <MultiSelect
            v-model="cfg.cam_idx_vec"
            :options="cams"
            optionLabel="label"
            optionValue="value"
            :disabled="!editEnabled"
            placeholder="Select Cameras"
            display="chip"
          />
        </div>
        <div class="form-group">
          <label for="conveyor-pos">Position: </label>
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
