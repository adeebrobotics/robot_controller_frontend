<script setup>
import { computed } from 'vue';
import PrismTextArea from './PrismTextArea.vue';
import MetaTop from './MetaTop.vue';
import EditorAce from './EditorAce.vue';

const props = defineProps({
    selectedComp: {
        type: {},
        required: false,
        default: {}
    }
});

const componentMap = {
    'none': null,
    'arc0': EditorAce, //PrismTextArea,
    'arc0.ax1': MetaTop
};

const currentComponent = computed(() => {
    return componentMap[props.selectedComp.key] || null;
});

</script>

<template>
    <div class="data-window flex-grow p-4 bg-white shadow-md my-4 h-full">
        <h2 class="text-xl font-bold bg-gray-100 p-1">{{ selectedComp.label }}</h2>
        <component :is="currentComponent" />
    </div>
</template>

<style scoped>

</style>

