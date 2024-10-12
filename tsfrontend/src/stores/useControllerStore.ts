import { type Ref, ref } from 'vue';
import { defineStore } from 'pinia';
import type { Controller, Axis, Group, Camera, Conveyor, Part, Ethercat } from './controller'; // Adjust the path as needed
import { sampleController } from './controller'; // Adjust the path as needed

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

    return {
        controller,
        init,
    };
});
