<template>
  <div class="mb-4 rounded shadow p-4">
    <div class="bg-gray-100 flex justify-between items-center p-2">
      <h3 class="text-lg font-semibold">Config Manager</h3>
      <div>
        <Button label="Read" @click="read" class="mr-2" /> <!-- Sync button -->
        <Button label="Write" @click="write" /> <!-- Update button -->
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import Button from 'primevue/button';
import ARCApi from '@/services/arc_api'; // Import the ARCApi class
import { useControllerStore } from '@/stores/useControllerStore'; // Import the controller store

const controller = useControllerStore(); // Access the controller store

const read = async () => {
    await controller.readConfig(); 
};

const write = async () => {
  const config = controller.writeConfig();
};
</script>

<style scoped>
/* Add any specific styles for the Config Manager here */
</style>

