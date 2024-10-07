<script setup>
import { computed } from 'vue';
import PrismTextArea from './PrismTextArea.vue';
import MetaTop from './MetaTop.vue';
import EditorAce from './EditorAce.vue';
import TheRuntime from './TheRuntime.vue';
import TheAxes from './TheAxis.vue';
import TheGroups from './TheGroups.vue';
import TheConveyor from './TheConveyor.vue';
import TheParts from './TheParts.vue';
import TheCamera from './TheCamera.vue';

const props = defineProps({
    selectedComp: {
        type: {},
        required: false,
        default: {}
    }
});

// TODO: Update to show the data for each component
const componentMap = {
    'none': null,
    'arc0': EditorAce, //PrismTextArea,
    // 'arc0.ax1': MetaTop
};

const currentComponent = computed(() => {
  var node = props.selectedComp;
    switch (node.label) {
      case 'Axes':
          return TheAxes;
      case 'Groups':
          return TheGroups;
      case 'Conveyors':
          return TheConveyor;
      case 'Parts':
          return TheParts;
      case 'Cameras':
          return TheCamera;
      default:
        return componentMap[props.selectedComp.key] || null;
    }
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

