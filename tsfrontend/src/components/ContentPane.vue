<script setup lang="ts">
import { ref, watch } from 'vue';
// import Breadcrumb from 'primevue/breadcrumb'; // Import PrimeVue Breadcrumb component
import Button from 'primevue/button'; // Import PrimeVue Button component
import { useTreeStore } from '@/stores/treeStore'; // Import the tree store
// import type { TreeNode } from '@/stores/treeui'; // Import the TreeNode type

const treeStore = useTreeStore(); // Access the tree store

const breadcrumbItems = ref([
  { label: 'Home', url: '/' },
  { label: 'Components', url: '/components' },
]); // Define initial breadcrumb items

const componentLabel = ref(''); // Define the component label

// // Function to build breadcrumb items based on the selected node
// const buildBreadcrumbs = (node: TreeNode) => {
//   const items = [{ label: 'Home', url: '/' }, { label: 'Components', url: '/components' }];
//   if (node) {
//     let currentNode = node;
//     const path = [];
//     while (currentNode) {
//       path.unshift({ label: currentNode.label, url: `/components/${currentNode.key}` });
//       currentNode = currentNode.parent; // Assuming each node has a reference to its parent
//     }
//     items.push(...path);
//   }
//   return items;
// };

// Watch for changes in the selectedKey from the tree store
watch(() => treeStore.selectedKey, (newKey) => {
  if (newKey == null) return;

  const selectedNode = treeStore.findNodeByKey(newKey);
  console.log('selectedKey changed to', selectedNode);
  componentLabel.value = selectedNode ? selectedNode.label : 'No Component Selected'; // Update the component label
  // breadcrumbItems.value = buildBreadcrumbs(selectedNode); // Update breadcrumb items
});

const addNew = () => {
  // Logic to add a new component
};

const remove = () => {
  // Logic to remove the selected component
};
</script>

<template>
  <div class="flex-grow p-4">
    <!-- <h3 class="text-lg font-semibold">Content</h3> -->
    
    <!-- <Breadcrumb :model="breadcrumbItems" /> Display component path using PrimeVue breadcrumbs -->
    
    <div class="flex items-center justify-between mb-4">
      <span class="text-xl font-bold">{{ componentLabel }}</span> <!-- Display the component label -->
      <div>
        <Button label="Add New" @click="addNew" class="mr-2" /> <!-- Add New button -->
        <Button label="Remove" @click="remove" /> <!-- Remove button -->
      </div>
    </div>
    
    <!-- Add your main content here -->
  </div>
</template>
