<template>
  <div class="flex-grow">
    <Toast />
    <ConfigManager /> <!-- Use the ConfigManager component -->
    <div class="flex items-center justify-between mb-4 p-4 shadow-inner">
      <span class="text-xl font-bold">{{ componentLabel }}</span> 
      <div>
        <Button v-if="addable" label="Add New" @click="addNew" class="mr-2" /> 
        <Button v-if="editable" label="Edit" @click="edit" class="mr-2" />
        <Button v-if="removable" label="Remove" @click="remove" class="mr-2" />
      </div>
    </div>
    <component :is="configComponent" :config="selectedNodeConfig" :compIdx="compIdx" :editEnabled="editEnabled"
      :newConfig="newConfig" @cancel="cancel" @created="created" @updated="updated" @error="error"
    /> <!-- Dynamically load the configuration component -->
    <div class="mt-4" v-if="showList">
        <li v-for="item in treeStore.getSelectedNode()?.children" :key="item.key" 
            @click="treeStore.selectNodeByKey(item.key)"
            class="list-item">
            {{ item.label }}
        </li>
    </div>
    <ConfirmDialog />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import Button from 'primevue/button';
import ConfirmDialog from 'primevue/confirmdialog';
import Toast from 'primevue/toast';

import { useTreeStore } from '@/stores/treeStore'; 
import { type TreeNode, NodeType } from '@/stores/treeui';
import type { ConfigType } from '@/stores/controller';
import { useControllerStore } from '@/stores/useControllerStore';
import { ROOT_KEY } from '@/stores/treeui';

import PartConfig from '@/components/comp_config/PartConfig.vue';
import AxisConfig from '@/components/comp_config/AxisConfig.vue';
import CameraConfig from '@/components/comp_config/CameraConfig.vue';
import GroupConfig from '@/components/comp_config/GroupConfig.vue';
import ConveyorConfig from '@/components/comp_config/ConveyorConfig.vue';
import EthercatConfig from '@/components/comp_config/EthercatConfig.vue';
import ConfigManager from '@/components/comp_config/ConfigManager.vue'; 
import { useConfirm } from "primevue/useconfirm";
import { useToast } from "primevue/usetoast";

const toast = useToast();

// Define the type for the configuration component
type ConfigComponent =  InstanceType<typeof PartConfig> |
                        InstanceType<typeof AxisConfig> |
                        InstanceType<typeof CameraConfig> |
                        InstanceType<typeof GroupConfig> |
                        InstanceType<typeof ConveyorConfig> |
                        InstanceType<typeof EthercatConfig> |
                        null;

const treeStore = useTreeStore(); 
const controller = useControllerStore();
const componentLabel = ref<string>(''); 
const selectedNodeType = ref<NodeType | null>(null); // To hold the selected part type
const selectedNodeConfig = ref<ConfigType | null>(null);

const addable = ref<boolean>(false);
const removable = ref<boolean>(false);
const editable = ref<boolean>(false);
const editEnabled = ref<boolean>(false);
const newConfig = ref<boolean>(false);

const showList = computed(() => {
  return ((selectedNodeType.value == NodeType.LIST ||
          selectedNodeType.value == NodeType.CONTROLLER) &&
         !newConfig.value);
});

const addableComponents = [NodeType.PART, NodeType.AXIS, NodeType.CAMERA, NodeType.GROUP, NodeType.CONVEYOR]
let configComponent: ConfigComponent = null; // Use a regular variable instead of a ref
// TODO: I guess we don't need a ref here since we can update it on the watch, 
//        we are loading the component on watch too.. so.. 
var compIdx = -1;
// Confirm dialog
const confirm = useConfirm();

// Watch for changes in the selectedKey from the tree store
watch(() => treeStore.selectedKey, (newKey) => {
  // TODO: do we need to change anything if nothing is selected?

  console.log('selectedKey.value', newKey);
    
  newConfig.value = false;
  if (newKey == null) return;
  
  const selectedNode = treeStore.getSelectedNode();
  selectedNodeConfig.value = controller.getConfigFromKey(newKey);
  console.log(selectedNodeConfig.value);
  componentLabel.value = selectedNode ? selectedNode.label : '';
  
  // Determine the part type and load the corresponding config component
  if (selectedNode) {
    compIdx = parseInt(newKey.split('.').pop() || '-1');
    selectedNodeType.value = selectedNode.type; // Assuming 'type' is a property of the node
    loadConfigComponent(selectedNode.type);
  }

  // TODO: making selectedNodeType accept null values make things a but ugly, how to fix?
  // Add is enabled if the component is a list or if the component is addable.
  if (selectedNodeType.value != null) {
    // Reset editEnabled. 
    editEnabled.value = false;

    removable.value = (selectedNodeType.value == NodeType.LIST);
    addable.value = (selectedNodeType.value == NodeType.LIST || addableComponents.includes(selectedNodeType.value));
    editable.value = (selectedNodeType.value != NodeType.LIST && selectedNodeType.value != NodeType.CONTROLLER);
  }
});

// Function to load the appropriate configuration component based on part type
// TODO: ConfigComponent type is not the correct way to do this since there are no common fields.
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
    case NodeType.ETHERCAT:
      configComponent = EthercatConfig as ConfigComponent; // Type assertion
      break;
    default:
      configComponent = null; // No component for unknown type
  }
};

const edit = () => {
  editEnabled.value = true;
};

const addNew = () => {
  function _getType(node: TreeNode | null) {
    if (node == null) { console.error("This shouldn't happen, but Unknown node type"); return; }

    if (node.type == NodeType.LIST) { 
      switch (node.label) {
        case 'Parts':      return NodeType.PART;
        case 'Axes':       return NodeType.AXIS;
        case 'Cameras':    return NodeType.CAMERA;
        case 'Groups':     return NodeType.GROUP;
        case 'Conveyors':  return NodeType.CONVEYOR;
        default:           return null;
      }
    }
    return node.type;
  }

  const nType = _getType(treeStore.getSelectedNode());
  if (nType == null) { console.error("Not an addable node type"); return; }
    
  newConfig.value = true;
  editEnabled.value = true;
  loadConfigComponent(nType);
  
};

const created = () => {
  editEnabled.value = false;
  const node = treeStore.getSelectedNode();
  var currentKey = node?.key;
  // TODO: this is not possible ideally... so maybe convert to an assert or som..
  if (currentKey == null) { console.error("No key found"); currentKey = ROOT_KEY }

  // select the newly created node if possible
  if (node?.type == NodeType.LIST) {
    const newIdx = (node.children.length ?? 0) - 1;
    const newkey = (newIdx >= 0) ? currentKey + '.' + newIdx : ROOT_KEY;
    treeStore.selectNodeByKey(newkey);
  }
  else {
    treeStore.selectNodeByKey(currentKey);
  }
  newConfig.value = false;
}

const updated = () => {
  console.log('updated');
  editEnabled.value = false;
}

const error = () => {
  editEnabled.value = false;
}

const removeComp = async (node: TreeNode) => {
  let success = false;
  if (node.type != NodeType.LIST) return false;

  const lastIdx = (node.children.length ?? 0) - 1;
  if (lastIdx < 0) { 
    console.error("No children to remove"); 
    return false; 
  }

  try {
    switch (node.label) {
      case 'Parts':
        success = await controller.removePart(lastIdx);
        break;
      case 'Axes':
        success = await controller.removeAxis(lastIdx);
        break;
      case 'Cameras':
        success = await controller.removeCamera(lastIdx);
        break;
      case 'Groups':
        success = await controller.removeGroup(lastIdx);
        break;
      case 'Conveyors':
        success = await controller.removeConveyor(lastIdx);
        break;
      default:
        console.error("Unknown component type");
        return false;
    }

    // Show toast message based on success or failure
    if (success) {
      toast.add({ severity: 'success', summary: 'Success', detail: `${node.label} removed`, life: 3000 });
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: `Failed to remove ${node.label}`, life: 3000 });
    }
  } catch (error) {
    console.error("Error removing component:", error);
    toast.add({ severity: 'error', summary: 'Connection Error', detail: `Could not connect to the server or server not initialized.`, life: 3000 });
  }

  return success;
}

const confirmRemove = () => {
  const node = treeStore.getSelectedNode();
  if (node != null) {
    removeComp(node);
  }
};

const showConfirmDialog = () => {
  confirm.require({
    message: 'Are you sure you want to remove this component?',
    header: 'Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: confirmRemove,
    reject: () => {
      console.log('Remove action canceled');
    }
  });
};

const remove = () => {
  showConfirmDialog();
};

const cancel = () => {
  editEnabled.value = false;

  if (newConfig.value) {
    newConfig.value = false;

    // TODO: do we need to do this? Or can we load the previous component?
    // selectedNodeConfig.value = null;
    // Load the parent?
    const parentKey = treeStore.getSelectedNode()?.key.split('.').slice(0, -1).join('.');
    console.log(parentKey);
    
    if (parentKey == null) { console.error("No parent key found"); return; }
    treeStore.selectNodeByKey(parentKey);
  }
};

</script>

<style scoped>

.list-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-left: 1rem;    /* ml-4 */
  margin-right: 1rem;   /* mr-4 */
  padding: 1rem;        /* p-4 */
  box-shadow: inset 0 0 3px #cecece;  /* shadow-inner */
  border-radius: 4px;
  list-style-type: none;
  cursor: pointer;
  color: var(--p-tree-color);
}

.list-item:hover {
  background-color: #f3f4f6;  /* hover:bg-gray-100 */
}

li {
  list-style: none;
}
</style>
