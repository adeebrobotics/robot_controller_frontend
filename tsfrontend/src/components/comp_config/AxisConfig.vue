<script setup lang="ts">
import { ref, watch } from 'vue';
import InputNumber from 'primevue/inputnumber';
import Select from 'primevue/select';
import type { Axis } from '@/stores/controller'
import { sample_components } from '@/stores/controller';
import CompActionButtons from '@/components/comp_config/CompActionButtons.vue';
import { useControllerStore } from '@/stores/useControllerStore';

const controller = useControllerStore();

const directionOptions = [
  { label: 'Straight', value: 'straight' },
  { label: 'Reverse', value: 'reverse' }
];

const props = defineProps<{
  config: Axis,
  editEnabled: boolean,
  newConfig: boolean,
}>();

const emit = defineEmits<{
  (e: 'update'): void;
  (e: 'cancel'): void;
  (e: 'created'): void;
}>();

const cfg = ref<Axis>(sample_components.axis);
// const newConfig = ref<boolean>(false);

const update = () => {
  // call controller update method?
}

const create = () => {
  console.log('create', cfg.value);
  const created: Axis = controller.createAxis(cfg.value);
  console.log('created', created);
  
  emit('created');

};

watch(() => props.config, (newVal) => { cfg.value = newVal; });

watch(() => props.newConfig, (oldVal, newVal) => {
  console.log("oldVal", oldVal)
  console.log("newVal", newVal)
  // newConfig.value = newVal; 
  // props.editEnabled = true;
});

// const edit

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
      <CompActionButtons :editEnabled="editEnabled" :newConfig="newConfig" @update="update" @cancel="$emit('cancel')" 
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
