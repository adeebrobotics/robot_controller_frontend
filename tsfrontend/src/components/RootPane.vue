<template>
    <div class="card">
        <Tabs v-model:value="app.currentTab">
            <TabList>
                <Tab value="0">Config</Tab>
                <Tab value="1">PyScript</Tab>
                <Tab value="2">3D Simulation</Tab>
                <Tab value="3">Jog Panel</Tab>
            </TabList>
            <TabPanels class="h-full min-h-[400px]">
                <TabPanel value="0">
                    <ConfigPane />
                </TabPanel>
                <TabPanel value="1">
                    <PyScriptWindow />
                </TabPanel>
                <TabPanel value="2">
                    <Sim3DWindow />
                </TabPanel>
                <TabPanel value="3">
                    <JogPanel />
                </TabPanel>
            </TabPanels>
        </Tabs>
    </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

import { ROOT_KEY } from '@/stores/treeui';
import { useTreeStore } from '@/stores/treeStore';
import { useAppStore, TabType } from '@/stores/useAppStore';

import Tabs from 'primevue/tabs';
import TabList from 'primevue/tablist';
import Tab from 'primevue/tab';
import TabPanels from 'primevue/tabpanels';
import TabPanel from 'primevue/tabpanel';
import PyScriptWindow from '@/components/PyScriptWindow.vue';
import Sim3DWindow from '@/components/Sim3DWindow.vue';
import ConfigPane from '@/components/comp_config/ConfigPane.vue';
import JogPanel from '@/components/JogPanel.vue';

const treeStore = useTreeStore();
const app = useAppStore();

watch (() => treeStore.selectedKey, (newKey) => {
    if (newKey !== ROOT_KEY) {
        console.log("newKey: " + newKey);   
        app.currentTab = TabType.CONFIG;
    }
});
</script>

<style>

.card {
    width: 100%;
    height: 100%;
    border: 2px;
  }
</style>