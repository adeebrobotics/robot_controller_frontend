<template>
    <li v-for="item in treeStore.getSelectedNode()?.children" :key="item.key" 
        @click="treeStore.selectNodeByKey(item.key)"
        class="list-item">
        {{ item.label }}
    </li>
</template>

<script setup lang="ts">
import { useTreeStore } from '@/stores/treeStore'; // Import the tree store

const treeStore = useTreeStore();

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