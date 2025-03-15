
<template>
  <div class="ethercat-config border m-2 p-4">

    <div class="mb-4 bg-gray-200 rounded-md p-4"><h3>Ethernet Configuration</h3></div>

    <div class="form-grid">
      <div class="form-group">
        <label for="network-state">Network State:</label>
        <span class="flex flex-row space-x-2">
          <InputText v-model="ethState" id="network-state" :disabled="true" />
          <Button label="Init Network" @click="initNetwork" :disabled="controller.networkInitDone" />
        </span>
      </div>
      <div class="form-group">
        <label for="network-mode">Ethenet Mode:</label>
        <SelectButton 
          v-model="ethMode" 
          :options="[
            { label: 'Op Mode', value: 'op' },
            { label: 'Pre-Op Mode', value: 'pre_op' }
          ]"
          optionLabel="label"
          optionValue="value"
          id="network-mode"
          @change="setNetworkMode"
        />
      </div>
    </div>
    <div class="form-grid">
    <div class="form-group">
      <label for="prioritize_usr_space_eth_drv">Prioritize User Space Ethernet Driver:</label>
      <SelectButton 
        v-model="ethernetConfig.prioritize_usr_space_eth_drv" 
        :options="[
          { label: 'Yes', value: true },
          { label: 'No', value: false }
        ]"
        optionLabel="label"
        optionValue="value"
        id="prioritize_usr_space_eth_drv" 
        :disabled="true"
      />
    </div>
    </div>
    <div class="mb-4 bg-gray-200 rounded-md p-4"><h3>EtherCAT Configuration</h3></div>
    <div class="form-grid">
    <div class="form-group">
      <label for="esi_file_path">ESI File Path:</label>
      <InputText v-model="ethercatConfig.esi_file_path" id="esi_file_path" :disabled="true" />
    </div>
    <div class="form-group">
      <label for="prioritize_esi_config">Prioritize ESI Config:</label>
      <SelectButton 
        v-model="ethercatConfig.prioritize_esi_config" 
        :options="[
          { label: 'Yes', value: true },
          { label: 'No', value: false }
        ]"
        optionLabel="label"
        optionValue="value"
        id="prioritize_esi_config" 
        :disabled="true"
      />
    </div>
    <div class="form-group">
      <label for="cycle_time">Cycle Time (ms):</label>
      <InputNumber v-model="ethercatConfig.cycle_time" id="cycle_time" mode="decimal" :disabled="true" />
    </div>
    <div class="form-group">
      <label for="shift_time">Shift Time (ms):</label>
      <InputNumber v-model="ethercatConfig.shift_time" id="shift_time" mode="decimal" :disabled="true" />
    </div>
    </div>
    <!-- <button @click="updateConfig">Update Configuration</button> -->
  </div>
</template>

<script setup lang="ts">
import { ref, defineProps, defineEmits, watch } from 'vue';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import SelectButton from 'primevue/selectbutton';
import { useToast } from 'primevue/usetoast';
import Button from 'primevue/button';
import { useControllerStore } from '@/stores/useControllerStore';

const toast = useToast();
const controller = useControllerStore();
const ethState = ref(controller.networkInitDone ? 'Initialized' : 'Not Initialized');
const ethMode = ref(controller.networkModeOp ? 'pre_op' : 'op');

const props = defineProps<{
    config: {
        ethernet: {
            prioritize_usr_space_eth_drv: boolean;
        },
        ethercat: {
            esi_file_path: string;
            prioritize_esi_config: boolean;
            cycle_time: number;
            shift_time: number;
        }
    },
    compIdx: number,
    editEnabled: boolean,
    newConfig: boolean,
}>();

const emit = defineEmits<{
  (e: 'update'): void;
}>();

const ethernetConfig = ref({ ...props.config.ethernet });
const ethercatConfig = ref({ ...props.config.ethercat });

const setNetworkMode = (event: any) => {
  console.log(event.value)
  controller.setNetworkMode(event.value);
}
const initNetwork = async () => {
  console.log('initNetwork');
  let success = await controller.initNetwork();
  if (success) toast.add({ severity: 'success', summary: 'Success', detail: 'Network Initialized', life: 3000 });
  else toast.add({ severity: 'error', summary: 'Error', detail: 'Network Initialization Failed', life: 3000 });
}

watch(() => controller.networkInitDone, (newVal: boolean) => {
  ethState.value = newVal ? 'Initialized' : 'Not Initialized';
});
watch(() => controller.networkModeOp, (newVal) => {
  ethMode.value = newVal ? 'pre_op' : 'op';
});
watch(() => props.config.ethernet, (newVal) => {
  ethernetConfig.value = { ...newVal };
});
watch(() => props.config.ethercat, (newVal) => {
  ethercatConfig.value = { ...newVal };
});

// const updateConfig = () => {
//   emit('update', { config: { ethernet: ethernetConfig.value, ethercat: ethercatConfig.value } });
// };
</script>

<style scoped>
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr; /* Two columns */
  gap: 10px; /* Space between grid items */
}

.form-group {
  display: flex;
  flex-direction: column; /* Stack label and input vertically */
  margin-bottom: 1rem;
}
</style>