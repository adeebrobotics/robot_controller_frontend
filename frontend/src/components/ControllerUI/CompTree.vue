<script setup>
import { ref, onMounted } from 'vue'
import Tree from 'primevue/tree';
import { controllerStore } from '@/stores/controller_store';

const store = controllerStore()

const expandedKeys = ref({});
const selectedKey = ref({});

onMounted(() => {
    // Expand the first controller
    // TODO: Make it expand the first controller instead of hardcoding
    expandedKeys.value = { 'arc0': true };
});

const emit = defineEmits(['nodeSelected']);

const onNodeSelect = (node) => {
    emit('nodeSelected', node);
};

const onNodeUnselect = (node) => {
    emit('nodeSelected', null);
};


</script>

<template>
    <div class="left-section w-1/4 p-4 bg-gray-200">
        <Tree id="ctree" :value="store.tree" v-model:expandedKeys="expandedKeys"
            v-model:selectionKeys="selectedKey"  selectionMode="single" 
            @nodeSelect="onNodeSelect" @nodeUnselect="onNodeUnselect"
         class="w-full">
        </Tree>
    </div>
</template>

<style scoped>
</style>