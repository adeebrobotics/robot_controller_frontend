<script setup lang="ts">
import { onMounted, ref } from 'vue';
import Tree from 'primevue/tree';
import { useTreeStore } from '@/stores/treeStore'; // Import the tree store
import { useControllerStore } from '@/stores/useControllerStore'; // Import the controller store

const treeStore = useTreeStore();
const controllerStore = useControllerStore();
const selectionKeys = ref([]);

const initex = "arc0"

onMounted(() => {
  controllerStore.init();
  treeStore.init(); 
});

const onSelect = (node: any) => {
  treeStore.selectNode(node);
};


</script>

<template>
  <div class="w-1/4 min-w-[300px] bg-gray-200 p-4">
    <h3 class="text-lg font-semibold pb-2">Controller Tree</h3>
    <Tree id="arc-tree" selectionMode="single"
        :value="treeStore.tree" 
        v-model:expandedKeys="treeStore.expandedKeys" 
        v-model:selectionKeys="selectionKeys"
        @nodeSelect="onSelect"
      />
  </div>
</template>
