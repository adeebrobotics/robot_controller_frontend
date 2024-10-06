
<script>
import { ref } from 'vue';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import Dialog from 'primevue/dialog';
import TheRuntime from './TheRuntime.vue';

export default {
  components: {
    Button,
    InputText,
    InputNumber,
    Dialog,
    TheRuntime,
  },
  setup() {
    const ip = ref('192.168.1.1'); // Default IP
    const port = ref(8080); // Default port
    const isConnected = ref(false);
    const dialogVisible = ref(false);
    const inputIp = ref('');
    const inputPort = ref(null);

    const showDialog = () => {
      inputIp.value = ip.value; // Pre-fill the dialog with current settings
      inputPort.value = port.value;
      dialogVisible.value = true;
    };

    const connect = () => {
      if (inputIp.value && inputPort.value) {
        ip.value = inputIp.value;
        port.value = inputPort.value;
        isConnected.value = true;
        dialogVisible.value = false;
      } else {
        alert('Please enter valid IP and Port.');
      }
    };

    return {
      ip,
      port,
      isConnected,
      dialogVisible,
      inputIp,
      inputPort,
      showDialog,
      connect
    };
  }
};
</script>


<template>
  <!-- <div class="network-settings"> -->
    <div class="connection-status w-full">
      <div v-if="!isConnected" class="flex w-full mx-auto  justify-between">
        <span>Network not Connected!</span>
        <Button label="Connect" @click="showDialog" />
      </div>
      <div v-else class="flex w-full mx-auto  justify-between">
        <p>Connected to IP: {{ ip }} on Port: {{ port }}</p>
        <TheRuntime/>
      </div>
    <!-- </div> -->

    <Dialog header="Connect to Network" :visible="dialogVisible" @hide="dialogVisible = false">
      <div>
        <label for="ip">IP Address:</label>
        <InputText id="ip" v-model="inputIp" />
      </div>
      <div>
        <label for="port">Port:</label>
        <InputNumber id="port" v-model.number="inputPort" />
      </div>
      <div class="dialog-footer">
        <Button label="Connect" @click="connect" />
        <Button label="Cancel" @click="dialogVisible = false" class="p-button-secondary" />
      </div>
    </Dialog>
  </div>
</template>

<style scoped>

.settings-title {
  margin-right: auto; /* Pushes the title to the left */
}

.dialog-footer {
  display: flex;
  justify-content: space-between;
}

/* Media query to hide the settings title on mobile */
@media (max-width: 600px) {
  .settings-title {
    display: none; /* Hides the title on mobile devices */
  }
}
</style>
