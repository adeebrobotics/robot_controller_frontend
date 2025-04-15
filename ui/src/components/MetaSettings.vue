
<template>
  <!-- the toolbar height is 44px total -->
  <div class="p-4 h-[100px] flex flex-col">
    <span class="flex justify-between">
      <h2 class="text-lg font-semibold">Server Settings</h2>
      <span class="flex space-x-2">
        <span class="flex items-center gap-2">
          <InputSwitch v-model="simulateMode" @change="toggleSimulate" />
          <label>{{ simulateMode ? 'Simulation On' : 'Simulation Off' }}</label>
        </span>
        <Button label="Connect" icon="pi pi-sign-in" @click="openDialog" :disabled="api.connected"/>
      </span>
    </span>
    <span v-if="api.connected" class="p-1">Connected to {{ api.baseUrl }}</span>
    <!-- Add your meta settings content here -->

    <!-- Dialog for connecting to server -->
    <Dialog header="Connect to Server" v-model:visible="showDialog" modal>
    <div class="space-y-4">
      <div class="flex flex-col">
        <label for="ip" class="mb-1 font-medium">IP Address</label>
        <InputText id="ip" v-model="ip" placeholder="Enter IP address" class="p-inputtext-sm" />
      </div>
      <div class="flex flex-col">
        <label for="port" class="mb-1 font-medium">Port</label>
        <InputText id="port" v-model="port" placeholder="Enter port" class="p-inputtext-sm" />
      </div>
    </div>
    <template #footer>
      <div class="flex justify-end space-x-2">
        <Button label="Cancel" icon="pi pi-times" class="p-button-text" @click="closeDialog" />
        <Button label="Connect" icon="pi pi-check" @click="() => { connectToServer(ip, port); closeDialog(); }" />
      </div>
    </template>
  </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import InputSwitch from 'primevue/inputswitch';
import { useApiStore } from '@/stores/useApiStore';

// Reactive variables for dialog visibility and input values
const showDialog = ref(false);
const ip = ref('127.0.0.1');
const port = ref('5000');
const simulateMode = ref(false);

const api = useApiStore();

const toggleSimulate = () => { api.simulate(simulateMode.value); };

async function connectToServer(ip: string, port: string) {
  const _port = parseInt(port);
  await api.connect(ip, _port);
}

// Function to open the dialog
function openDialog() {
  showDialog.value = true;
}

// Function to close the dialog
function closeDialog() {
  showDialog.value = false;
}
</script>