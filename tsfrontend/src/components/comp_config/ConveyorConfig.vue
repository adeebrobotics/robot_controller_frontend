<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import InputNumber from 'primevue/inputnumber';
import InputText from 'primevue/inputtext';
import type { Conveyor } from '@/stores/controller'; // Assuming you have a Conveyor type defined
import CompActionButtons from '@/components/comp_config/CompActionButtons.vue'; // Import action buttons

const props = defineProps<{
  config: Conveyor, // Use the appropriate type for the conveyor configuration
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
    <div class="conveyor border m-2 p-4">
      <div class="form-grid">
        <div class="form-group">
          <label for="conveyor-width">Width (mm): </label>
          <InputNumber v-model.number="config.width" id="conveyor-width" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="conveyor-length">Length (mm): </label>
          <InputNumber v-model.number="config.length" id="conveyor-length" mode="decimal" :step="0.1" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="conveyor-cam_idx_vec">Camera Indices: </label>
          <InputText v-model="config.cam_idx_vec" id="conveyor-cam_idx_vec" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
        </div>
        <div class="form-group">
          <label for="conveyor-pos">Position: </label>
          <InputText v-model="config.pos" id="conveyor-pos" :disabled="!editEnabled" /> <!-- Disabled when editEnabled is false -->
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
