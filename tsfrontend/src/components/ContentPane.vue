<script setup lang="ts">
import { ref, watch, defineAsyncComponent } from 'vue';
import Button from 'primevue/button';
import { useTreeStore } from '@/stores/treeStore'; 
import { NodeType } from '@/stores/treeui';
import type { ConfigType } from '@/stores/controller';
import { useControllerStore } from '@/stores/useControllerStore';
import AxisConfig from '@/components/comp_config/AxisConfig.vue';
import PartConfig from '@/components/comp_config/PartConfig.vue';
import CameraConfig from '@/components/comp_config/CameraConfig.vue';
import GroupConfig from '@/components/comp_config/GroupConfig.vue';
import ConveyorConfig from '@/components/comp_config/ConveyorConfig.vue';

// Define the type for the configuration component
type ConfigComponent =  InstanceType<typeof PartConfig> |
                        InstanceType<typeof AxisConfig> |
                        InstanceType<typeof CameraConfig> |
                        InstanceType<typeof GroupConfig> |
                        InstanceType<typeof ConveyorConfig> |
                        null;

const treeStore = useTreeStore(); 
const controller = useControllerStore();
const componentLabel = ref<string>(''); 
const selectedNodeType = ref<NodeType | null>(null); // To hold the selected part type
const selectedNodeConfig = ref<ConfigType | null>(null);

let configComponent: ConfigComponent = null; // Use a regular variable instead of a ref

// Watch for changes in the selectedKey from the tree store
watch(() => treeStore.selectedKey, (newKey) => {
  if (newKey == null) return;

  const selectedNode = treeStore.getSelectedNode();
  console.log('selectedKey changed to', newKey);
  console.log(controller.getConfigFromKey(newKey));
  selectedNodeConfig.value = controller.getConfigFromKey(newKey);
  componentLabel.value = selectedNode ? selectedNode.label : '';

  // Determine the part type and load the corresponding config component
  if (selectedNode) {
    selectedNodeType.value = selectedNode.type; // Assuming 'type' is a property of the node
    loadConfigComponent(selectedNode.type);
  }
});

// Function to load the appropriate configuration component based on part type
const loadConfigComponent = (partType: NodeType) => {
  switch (partType) {
    case NodeType.PART:
      configComponent = PartConfig as ConfigComponent; // Type assertion
      break;
    case NodeType.AXIS:
      configComponent = AxisConfig as ConfigComponent; // Type assertion
      break;
    case NodeType.CAMERA:
      configComponent = CameraConfig as ConfigComponent; // Type assertion
      break;
    case NodeType.GROUP:
      configComponent = GroupConfig as ConfigComponent; // Type assertion
      break;
    case NodeType.CONVEYOR:
      configComponent = ConveyorConfig as ConfigComponent; // Type assertion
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
  if (selectedNodeConfig.value == null) return;
  // controller.updateConfig(treeStore.selectedKey, selectedNodeConfig.value);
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
      <component :is="configComponent" :config="selectedNodeConfig"/> <!-- Dynamically load the configuration component -->
    </div>
  </div>
</template>
