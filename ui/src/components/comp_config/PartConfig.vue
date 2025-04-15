<script setup lang="ts">

import { ref, watch } from 'vue'
import InputNumber from 'primevue/inputnumber';
import SelectButton from 'primevue/selectbutton';
import type { Part } from '@/stores/controller';
import { sample_components } from '@/stores/controller';
import CompActionButtons from '@/components/comp_config/CompActionButtons.vue'; 
import { useControllerStore } from '@/stores/useControllerStore';
import { useToast } from 'primevue/usetoast';

const toast = useToast();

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
  compIdx: number,
}>();

const emit = defineEmits<{
  (e: 'updated'): void;
  (e: 'cancel'): void;
  (e: 'created'): void;
}>();

const controller = useControllerStore();
const cfg = ref<Part>(props.newConfig ? { ...sample_components.part } : { ...props.config });
var savedCfg: Part = { ...cfg.value };

watch(() => props.config, (newVal) => {
  if (!props.newConfig) {
    cfg.value = newVal;
    savedCfg = newVal;
  }
});

const create = async () => {  
  let success = false;
  try {
    success = await controller.createPart(cfg.value);
    if (success) { 
      toast.add({ severity: 'success', summary: 'Success', detail: 'Part configuration created successfully', life: 3000 });
      emit('created'); 
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to create part configuration', life: 3000 });
    }
  } catch (error) {
    console.error("Error creating configuration:", error);
    toast.add({ severity: 'error', summary: 'Connection Error', detail: 'Could not connect to the server or server not initialized.', life: 3000 });
  }
};

const update = async () => {
  const updateSuccess = await controller.updatePart(props.compIdx, cfg.value); 
  if (updateSuccess) { savedCfg = cfg.value; }
  emit('updated');
};

const cancel = () => {
  cfg.value = savedCfg;
  emit('cancel');
};

</script>

<template>
    <div class="part border m-2 p-4">
        <div class="form-grid">
            <div class="form-group">
                <label for="part-width">Width (mm): </label>
                <InputNumber 
                    v-model.number="cfg.width" 
                    id="part-width" 
                    mode="decimal" 
                    :step="0.1" 
                    :disabled="!editEnabled" 
                />
            </div>
            <div class="form-group">
                <label for="part-length">Length (mm): </label>
                <InputNumber 
                    v-model.number="cfg.length" 
                    id="part-length" 
                    mode="decimal" 
                    :step="0.1" 
                    :disabled="!editEnabled" 
                />
            </div>
            <div class="form-group">
                <label for="part-height">Height (mm): </label>
                <InputNumber 
                    v-model.number="cfg.height" 
                    id="part-height" 
                    mode="decimal" 
                    :step="0.1" 
                    :disabled="!editEnabled" 
                />
            </div>
            <div class="form-group">
                <label for="part-mass">Mass (Kg): </label>
                <InputNumber 
                    v-model.number="cfg.mass" 
                    id="part-mass" 
                    mode="decimal" 
                    :step="0.001" 
                    :disabled="!editEnabled" 
                />
            </div>
            <div class="form-group">
                <label for="part-inertia_zz">Inertia Zz (Kg.mm<sup>2</sup>): </label>
                <InputNumber 
                    v-model.number="cfg.inertia_zz" 
                    id="part-inertia_zz" 
                    mode="decimal" 
                    :step="0.1" 
                    :disabled="!editEnabled" 
                />
            </div>
            <div class="form-group">
                <label for="part-label">Label: </label>
                <SelectButton 
                    v-model="cfg.label" 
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
                    v-model.number="cfg.max_linear_error" 
                    id="part-max_linear_error" 
                    mode="decimal" 
                    :step="0.1" 
                    :disabled="!editEnabled" 
                    :min="0"
                    :max="100"
                />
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
