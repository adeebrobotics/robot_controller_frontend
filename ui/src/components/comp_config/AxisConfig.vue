<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import InputNumber from 'primevue/inputnumber';
import Select from 'primevue/select';
import type { Axis } from '@/stores/controller'
import { sample_components } from '@/stores/controller';
import CompActionButtons from '@/components/comp_config/CompActionButtons.vue';
import { useControllerStore } from '@/stores/useControllerStore';
import { useToast } from 'primevue/usetoast';

const controller = useControllerStore();
const toast = useToast();

const directionOptions = [
  { label: 'Straight', value: 'straight' },
  { label: 'Reverse', value: 'reverse' }
];

const props = defineProps<{
  config: Axis,
  // cfgKey: string, // Don't need this now, but maybe we might and can skip the idx?
  compIdx: number,
  editEnabled: boolean,
  newConfig: boolean,
}>();

const emit = defineEmits<{
  (e: 'updated'): void;
  (e: 'cancel'): void;
  (e: 'created'): void;
}>();

const cfg = ref<Axis>(sample_components.axis);
// TODO: do we need to do a deep copy?
// TODO: Maybe we should implement a Clone method for all components?
var savedCfg: Axis = { ...cfg.value }; // Save the config for update (need to reset when cancel is pressed)
// const newConfig = ref<boolean>(false);

const update = async () => {
  try {
    // Call controller update method
    const updateSuccess = await controller.updateAxis(props.compIdx, cfg.value);
    if (updateSuccess) {
      savedCfg = cfg.value;
      toast.add({ severity: 'success', summary: 'Success', detail: 'Configuration updated successfully', life: 3000 });
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to update configuration', life: 3000 });
    }
    emit('updated');
  } catch (error) {
    console.error("Error updating configuration:", error);
    toast.add({ severity: 'error', summary: 'Connection Error', detail: 'Could not connect to the server or server not initialized.', life: 3000 });
  }
}

const create = async () => {
  try {
    console.log('create', cfg.value);
    const created: boolean = await controller.createAxis(cfg.value);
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

const cancel = () => {
  if (savedCfg != null) { cfg.value = savedCfg; }
  emit('cancel');
}

// TODO: is there a better way than to use both watch and onMounted?
//       we need to decouple the prop config for editing, so maybe this is the only way..
watch(() => props.config, (newVal) => { 
  savedCfg = newVal;
  cfg.value = newVal; 
});
onMounted(() => {
  cfg.value = props.newConfig ? sample_components.axis : props.config;
});

</script>

<template>
  <div class="axis border m-2 p-4">
    <div class="form-grid">
        <div class="form-group">
          <label>Encoder Offset:</label>
          <InputNumber
            v-model="cfg.enco_offst"
            mode="decimal"
            :step="1"
            :disabled="!editEnabled"
          />
        </div>
        <div class="form-group">
          <label>Gear Ratio:</label>
          <InputNumber
            v-model="cfg.gear_ratio"
            mode="decimal"
            :step="0.1"
            :disabled="!editEnabled"
          />
        </div>
        <div class="form-group">
          <label>Direction:</label>
          <Select
            v-model="cfg.direction"
            :options="directionOptions"
            optionLabel="label"
            optionValue="value"
            :disabled="!editEnabled"
          />
        </div>
        <div class="form-group">
          <label>Network Index:</label>
          <InputNumber
            v-model="cfg.network_idx"
            mode="decimal"
            :step="1"
            :disabled="!editEnabled"
          />
        </div>
    </div>
      <CompActionButtons :editEnabled="editEnabled" :newConfig="newConfig" @update="update" @cancel="cancel" 
        @create="create" />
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
