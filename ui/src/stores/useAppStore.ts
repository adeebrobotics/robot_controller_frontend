import { defineStore } from 'pinia';
import { ref } from 'vue';

export enum TabType {
    CONFIG = '0',
    SCRIPT = '1',
    SIMULATION = '2'
}

export const useAppStore = defineStore('app', () => {
    const currentTab = ref<TabType>(TabType.CONFIG);
    
    // Function to switch tabs
    const switchTab = (tab: TabType) => {
        currentTab.value = tab;
    };

    return {
        currentTab,
        switchTab,
    };
});
