import { type Ref, ref } from 'vue';
import { defineStore } from 'pinia';
import type { Controller, Axis, Group, Camera, Conveyor, Part, Ethercat, ConfigType } from './controller'; // Adjust the path as needed
import { sampleController } from './controller'; 
import { findConfigFromKey } from './treeui';

const emptyController: Controller = {
    ethernet: {
        prioritize_usr_space_eth_drv: false,
    },
    ethercat: {
        esi_file_path: '',
        prioritize_esi_config: false,
        cycle_time: 0,
        shift_time: 0,
    },
    axes: [],
    groups: [],
    cameras: [],
    conveyors: [],
    parts: [],
};

export const useControllerStore = defineStore('controller', () =>{
    const controller: Ref<Controller> = ref(emptyController);
    const init_sample = () => {
        controller.value = sampleController;
    }

    const init= () => {
        // TODO: for now we'll use the sample controller.
        init_sample();
    }

    const getConfigFromKey = (key: string): ConfigType | null => {
        const cfg = findConfigFromKey(key, controller.value);
        if (cfg == null) console.log('No config found for key', key);
        return JSON.parse(JSON.stringify(cfg));
    }

    return {
        controller,
        init,
        getConfigFromKey,
    };
});
