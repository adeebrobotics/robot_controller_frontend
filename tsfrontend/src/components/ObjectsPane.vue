<script setup lang="ts">
import { onMounted, ref } from 'vue';
import Tree from 'primevue/tree';
import { useTreeStore } from '@/stores/treeStore'; // Import the tree store
import { useControllerStore } from '@/stores/useControllerStore'; // Import the controller store

const treeStore = useTreeStore();
const controllerStore = useControllerStore();
const selectionKeys = ref([]);

onMounted(() => {
  controllerStore.init(); // Initialize the tree from the controller store
  treeStore.init(controllerStore.controller); // Load the tree data

  console.log(treeStore.expandedKeys);
});

const onSelect = (node: any) => {
  treeStore.selectNode(node);
  // selectionKeys.value = node.keys;
};
</script>

<template>
  <div class="w-1/4 min-w-[200px] bg-gray-200 p-4">
    <h3 class="text-lg font-semibold">Controller Tree: {{ treeStore.selectedKey }}</h3>
    <Tree id="arc-tree" selectionMode="single"
        :value="treeStore.tree" 
        v-model:expandedKeys="treeStore.expandedKeys" 
        v-model:selectionKeys="selectionKeys"
        @nodeSelect="onSelect"
      />
  </div>
</template>
