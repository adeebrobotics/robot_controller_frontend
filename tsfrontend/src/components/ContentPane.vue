<template>
  <component :is="currentComponent" />
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';

import ConfigPane from '@/components/comp_config/ConfigPane.vue';
import ARCSripting from '@/components/ARCSripting.vue';
import ScriptTest from '@/components/ScriptTest.vue';
import { ROOT_KEY } from '@/stores/treeui';
import { useTreeStore } from '@/stores/treeStore';

const treeStore = useTreeStore();

// Computed property to determine the current component based on selectedKey
const currentComponent = computed(() => {
  const selKey = treeStore.selectedKey;
  return selKey === ROOT_KEY ? ScriptTest : ConfigPane;
});

// Set initial value based on selected key when the component is mounted
onMounted(() => {
  // This is optional since the computed property will handle it
  // You can perform any additional logic here if needed
});
</script>
