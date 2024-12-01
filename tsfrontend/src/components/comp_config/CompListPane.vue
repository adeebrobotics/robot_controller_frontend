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