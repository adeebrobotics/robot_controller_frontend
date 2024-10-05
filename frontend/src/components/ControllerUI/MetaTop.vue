<script setup>
import { ref, computed } from 'vue';
import Menubar from 'primevue/menubar';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Dialog from 'primevue/dialog';

import TheRuntime from './TheRuntime.vue';
import TheAxes from './TheAxis.vue';
import TheGroups from './TheGroups.vue';
import TheConveyor from './TheConveyor.vue';
import TheParts from './TheParts.vue';
import TheCamera from './TheCamera.vue';

const visible = ref(false);
const shownComp = ref(null);

const items = ref([
    { label: 'Runtime', to: '/',  comp: TheRuntime,
        command: () => showCompEditor(TheRuntime)
    },
    { label: 'Groups', to: '/team', comp: TheGroups,
        command: () => showCompEditor(TheGroups)
    },
    { label: 'Axes', to: '/solutions', comp: TheAxes,
        command: () => showCompEditor(TheAxes)
    },
    { label: 'Conveyor', to: '/contact', comp: TheConveyor,
        command: () => showCompEditor(TheConveyor)
    },
    { label: 'Parts', to: '/contact', comp: TheParts,
        command: () => showCompEditor(TheParts)
    },
    { label: 'Camera', to: '/camera', comp: TheCamera,
        command: () => showCompEditor(TheCamera)
    }
]);

// const shownComp = computed(() => {
//     return componentMap[props.selectedComp.key] || null;
// });

const showCompEditor = (comp) => {
    shownComp.value = comp;
    visible.value = true;
}
</script>

<template>
    <div class="meta-settings h-20 p-4 bg-white w-full max-w-7xl mx-auto shadow-md flex justify-between">
        <h2 class="text-xl font-bold">Meta settings</h2>
        <Menubar :model="items" class="p-menubar navbar-top w-full lg:w-auto"/>
    </div>
    <Dialog v-model:visible="visible" modal header="Edit" :style="{ width: '25rem' }">
        <!-- <span class="text-surface-500 dark:text-surface-400 block mb-8">Update your information.</span> -->
        <component :is="shownComp" />
    </Dialog>
</template>