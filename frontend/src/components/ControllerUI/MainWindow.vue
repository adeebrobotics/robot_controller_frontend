<script setup>
import { computed } from 'vue';
import MetaTop from './MetaTop.vue';
import PrismTextArea from './PrismTextArea.vue';

const props = defineProps({
    selectedCompKey: {
        type: String,
        required: false,
        default: ""
    }
});

const componentMap = {
    'none': null,
    'arc0': PrismTextArea,
    'arc0.ax1': MetaTop
};

const currentComponent = computed(() => {
    return componentMap[props.selectedCompKey] || null;
});

</script>

<template>
    <div class="data-window flex-grow p-4 bg-white shadow-md my-4 h-full">
        <h2 class="text-xl font-bold">Data Window</h2>
        <component :is="currentComponent" />
    </div>
</template>

<style scoped>

</style>

