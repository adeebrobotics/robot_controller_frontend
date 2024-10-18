<script setup lang="ts">
import { ref, watch, defineAsyncComponent } from 'vue';
import Button from 'primevue/button';
import ConfirmDialog from 'primevue/confirmdialog';
import ConfirmationService from 'primevue/confirmationservice';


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
import ConfigManager from '@/components/comp_config/ConfigManager.vue'; 
import { useConfirm } from "primevue/useconfirm";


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

const addable = ref<boolean>(false);
const removable = ref<boolean>(false);
const editable = ref<boolean>(false);
const editEnabled = ref<boolean>(false);
const newConfig = ref<boolean>(false);


const addableComponents = [NodeType.PART, NodeType.AXIS, NodeType.CAMERA, NodeType.GROUP, NodeType.CONVEYOR]
let configComponent: ConfigComponent = null; // Use a regular variable instead of a ref
// TODO: I guess we don't need a ref here since we can update it on the watch, 
//        we are loading the component on watch too.. so.. 
var compIdx = -1;
// Confirm dialog
const confirm = useConfirm();

// Watch for changes in the selectedKey from the tree store
watch(() => treeStore.selectedKey, (newKey) => {
  console.log('watch treeStore.selectedKey', newKey);
  // TODO: do we need to change anything if nothing is selected?
  newConfig.value = false;
  if (newKey == null) return;
  
  const selectedNode = treeStore.getSelectedNode();
  selectedNodeConfig.value = controller.getConfigFromKey(newKey);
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
  const currentKey = treeStore.getSelectedNode()?.key;

  var parentKey = ''
  if (currentKey == null) { console.error("No key found"); parentKey = ROOT_KEY }
  parentKey = currentKey?.split('.').slice(0, -1).join('.') || ROOT_KEY;
  console.log(parentKey)
  treeStore.selectNodeByKey(parentKey);
}

const updated = () => {
  console.log('updated');
  editEnabled.value = false;
}

const removeComp = async (node: TreeNode) => {
    if(node.type != NodeType.LIST) return false;
    // TODO: NOTE: we can just say remove without the index and make it remove the last, but 
    //  maybe we should do this explicitely, 
    const lastIdx = (node.children.length ?? 0) - 1;
    if (lastIdx < 0) { console.error("No children to remove"); return false; }
 
    console.log( lastIdx);
    switch (node.label) {
      case 'Parts':
        return await controller.removePart(lastIdx);
      case 'Axes':
        return await controller.removeAxis(lastIdx);
      case 'Cameras':
        return await controller.removeCamera(lastIdx);
      case 'Groups':
        return await controller.removeGroup(lastIdx);
      case 'Conveyors':
        return await controller.removeConveyor(lastIdx);
      default:
        console.error("Unknown component type");
    }
    return true;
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

<template>
  <div class="flex-grow">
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
      :newConfig="newConfig" @cancel="cancel" @created="created" @updated="updated"
    /> <!-- Dynamically load the configuration component -->
    <ConfirmDialog />
  </div>
</template>
