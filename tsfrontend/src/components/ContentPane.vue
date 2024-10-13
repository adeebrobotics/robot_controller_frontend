<script setup lang="ts">
import { ref, watch, defineAsyncComponent } from 'vue';
import Button from 'primevue/button';
import { useTreeStore } from '@/stores/treeStore'; 
import { NodeType } from '@/stores/treeui';
import PartConfig from './comp_config/PartConfig.vue';

// Define the type for the configuration component
type ConfigComponent = InstanceType<typeof PartConfig> | null;

const treeStore = useTreeStore(); 

const componentLabel = ref<string>(''); 
const selectedPartType = ref<NodeType | null>(null); // To hold the selected part type
let configComponent: ConfigComponent = null; // Use a regular variable instead of a ref

// Watch for changes in the selectedKey from the tree store
watch(() => treeStore.selectedKey, (newKey) => {
  if (newKey == null) return;

  const selectedNode = treeStore.getSelectedNode();
  console.log('selectedKey changed to', selectedNode);
  componentLabel.value = selectedNode ? selectedNode.label : '';

  // Determine the part type and load the corresponding config component
  if (selectedNode) {
    selectedPartType.value = selectedNode.type; // Assuming 'type' is a property of the node
    loadConfigComponent(selectedNode.type);
  }
});

// Function to load the appropriate configuration component based on part type
const loadConfigComponent = (partType: NodeType) => {
  switch (partType) {
    case NodeType.PART:
      // TODO: this casting hack gets rid of the type checker, but maybe we should actually fix it
      // configComponent = PartConfig as any as ConfigComponent; // Type assertion
      configComponent = PartConfig as ConfigComponent; // Type assertion
      break;
    default:
      configComponent = null; // No component for unknown type
  }
};

const addNew = () => {
  // Logic to add a new component
};

const remove = () => {
  // Logic to remove the selected component
};

const sync = () => {
  // Logic to sync the configuration
};

const update = () => {
  // Logic to update the configuration
};
</script>

<template>
  <div class="flex-grow">
    <!-- Manage Section -->
    <div class="mb-4 rounded shadow p-4">
      <div class="bg-gray-100 flex justify-between items-center p-2">
        <h3 class="text-lg font-semibold">Config Manager</h3>
        <div>
          <Button label="Sync" @click="sync" class="mr-2" /> <!-- Sync button -->
          <Button label="Update" @click="update" /> <!-- Update button -->
        </div>
      </div>
      <div class="flex items-center justify-between mb-4 p-4 shadow-inner">
        <span class="text-xl font-bold">{{ componentLabel }}</span> 
        <div>
          <Button label="Add New" @click="addNew" class="mr-2" /> 
          <Button label="Remove" @click="remove" />
        </div>
      </div>
      <component :is="configComponent" :selectedNode="selectedPartType"/> <!-- Dynamically load the configuration component -->
    </div>
  </div>
</template>
