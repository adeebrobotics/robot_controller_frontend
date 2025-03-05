<template>
    <div class="flex h-full">
        <!-- Left Pane -->
        <div class=" min-w-[500px] w-1/2 border-r">
            <Accordion :multiple="true">
                <AccordionPanel v-for="axis in axes" :key="axis.name" :value="axis.name">
                    <AccordionHeader>{{ axis.label }}</AccordionHeader>
                    <AccordionContent>
                        <AxisParams :axis="axis"/>
                    </AccordionContent>
                </AccordionPanel>
            </Accordion>
        </div>
        
        <!-- Right Split Panes -->
        <div class=" min-w-[500px] w-1/2 flex flex-col">
            <JogButtons />
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import Accordion from 'primevue/accordion';
import AccordionPanel from 'primevue/accordionpanel';
import AccordionHeader from 'primevue/accordionheader';
import AccordionContent from 'primevue/accordioncontent';
import AxisParams from './jog_panel/AxisParams.vue';
import JogButtons from './jog_panel/JogButtons.vue';

const axes = ref([
    {
        name: "axis_0",
        label: "Axis 0",
        position: 0,
    },
    {
        name: "axis_1",
        label: "Axis 1",
        position: 0,
    },
    {
        name: "axis_2",
        label: "Axis 2",
        position: 0,
    }
]);
</script>

<style scoped>
:deep(.p-accordion-header) {
    padding: 0.75rem 1rem;
}

:deep(.p-accordion-content) {
    padding: 1rem;
}
</style>
