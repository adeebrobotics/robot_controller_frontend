<template>
    <div class="card">
        <Tabs value="0">
            <TabList>
                <Tab value="0">PyScript</Tab>
                <Tab value="1">3D Simulation</Tab>
            </TabList>
            <TabPanels class="h-full min-h-[400px]">
                <TabPanel value="0">
                    <PyScriptWindow />
                </TabPanel>
                <TabPanel value="1">
                    <Sim3DWindow />
                </TabPanel>
            </TabPanels>
        </Tabs>
    </div>
</template>

<script setup>
import Tabs from 'primevue/tabs';
import TabList from 'primevue/tablist';
import Tab from 'primevue/tab';
import TabPanels from 'primevue/tabpanels';
import TabPanel from 'primevue/tabpanel'

import PyScriptWindow from '@/components/PyScriptWindow.vue';
import Sim3DWindow from '@/components/Sim3DWindow.vue';
</script>

<style>

.card {
    width: 100%;
    height: 100%;
    border: 2px;
  }
</style>