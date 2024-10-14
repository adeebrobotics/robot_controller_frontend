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

    const createAxis = (axis: Axis) => {
        const oldlen = controller.value.axes.length;
        controller.value.axes.push(axis);
        console.log('created axis. axes:', controller.value.axes);
        return controller.value.axes[oldlen];
    }

    const createCamera = (camera: Camera) => {
        const oldlen = controller.value.cameras.length;
        controller.value.cameras.push(camera);
        console.log('created camera. cameras:', controller.value.cameras);
        return controller.value.cameras[oldlen];
    }

    const createConveyor = (conveyor: Conveyor) => {
        const oldlen = controller.value.conveyors.length;
        controller.value.conveyors.push(conveyor);
        console.log('created conveyor. conveyors:', controller.value.conveyors);
        return controller.value.conveyors[oldlen];
    }

    const createGroup = (group: Group) => {
        const oldlen = controller.value.groups.length;
        controller.value.groups.push(group);
        console.log('created group. groups:', controller.value.groups);
        return controller.value.groups[oldlen];
    }

    const createPart = (part: Part) => {
        const oldlen = controller.value.parts.length;
        controller.value.parts.push(part);
        console.log('created part. parts:', controller.value.parts);
        return controller.value.parts[oldlen];
    }
    
    return {
        controller,
        init,
        getConfigFromKey,
        createAxis,
        createCamera,
        createConveyor,
        createGroup,
        createPart,
    };
});
