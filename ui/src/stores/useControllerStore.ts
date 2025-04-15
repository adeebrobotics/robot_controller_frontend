import { type Ref, ref } from 'vue';
import { defineStore } from 'pinia';
import type { Controller, Axis, Group, Camera, Conveyor, Part, Ethercat, ConfigType, Ethernet, } from './controller'; // Adjust the path as needed
import { sampleController } from './controller'; 
import { findConfigFromKey } from './treeui';
import { ROOT_KEY } from './treeui';
import { useApiStore } from './useApiStore';
import ARCApi from '@/services/arc_api';

const DEFAULT_IP = '127.0.0.1';
const DEFAULT_PORT = 5000;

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

export const useControllerStore = defineStore('controller', () => {
    const controller: Ref<Controller> = ref(emptyController);
    // ARCAPI handles all the API calls, but we need to initialize it with the IP:port
    // TODO: make it work in simulation mode without connecting to the server..
    const apiStore = useApiStore();
    // Handle this using errors instead of null? 
    const api = ref<ARCApi | null>(null);

    // Init state of the network and mode (etherCAT Master)
    let networkInitDone: Ref<boolean> = ref(false);
    let networkModeOp: Ref<boolean> = ref(true); // what is the default? 'Op' == true, 'preOp' = false

    const init_api = async (ip: string, port: number) => {
        await apiStore.connect(ip, port);
        return apiStore.getApiConnection();
    }
    const init_sample = () => {
        controller.value = sampleController;
    }

    const asyncInit = async () => {
        // TODO: for now we'll use the sample controller.
        api.value = await init_api(DEFAULT_IP, DEFAULT_PORT);
        console.log('asyncInit api: ', api.value);
        if (api.value) {
            console.log('asyncInit initNetwork: ');
            networkInitDone.value = await api.value.initNetwork();

            return networkInitDone.value;
        }
        else return false;
    }

    const init = () => {
        // TODO: for now we'll use the sample controller.
        init_sample();
        asyncInit(); // Do not wait for async calls to finish.
    }

    // Method to read configuration from the server
    const readConfig = async () => {
        try {
            if (!api.value) {
                api.value = apiStore.getApiConnection();
            }
            const config = await api.value.getConfig(); // Call the getConfig API
            controller.value = config; // Update the controller state with the fetched config
            console.log('Configuration read successfully:', controller.value);
        } catch (error) {
            console.error('Error reading configuration:', error);
        }
    };

    // Method to write configuration to the server
    const writeConfig = async () => {
        try {
            if (!api.value) {
                api.value = apiStore.getApiConnection();
            }
            const response = await api.value.setConfig(controller.value); // Call the setConfig API
            console.log('Configuration written successfully:', response);
        } catch (error) {
            console.error('Error writing configuration:', error);
        }
    };

    // TODO: update this when we know how we want the ethernet and ethercat configs to be displayeds
    const getConfigFromKey = (key: string): ConfigType | null => {
        console.log('getConfigFromKey', key);
        if (key == `${ROOT_KEY}.ecat`) {
            return { ethernet: controller.value.ethernet, ethercat: controller.value.ethercat };
        }

        const cfg = findConfigFromKey(key, controller.value);
        if (cfg == null) console.log('No config found for key', key);
        return JSON.parse(JSON.stringify(cfg));
    }

    ///////////////////////////// TODO: Move these above /////////////////////////////////////////////

    type ConfigListSectionName = 'axes' | 'cameras' | 'conveyors' | 'groups' | 'parts';
    const createComp = async (secName: ConfigListSectionName, 
                              component: Axis | Camera | Conveyor | Group | Part): Promise<boolean> => {
        
        const oldlen = controller.value[secName].length; 
        let success = false;

        if(!api.value) api.value = apiStore.getApiConnection();
        
        // Call the relevant ARCApi method
        // TODO: is there a better way to do this than using the `?? false`?
        if (secName === 'axes') {
            success = await api.value?.appendAxis(component as Axis) ?? false;
            controller.value['axes'].push(component as Axis); 
        } else if (secName === 'cameras') {
            success = await api.value?.appendCamera(component as Camera) ?? false;
            controller.value['cameras'].push(component as Camera);
        } else if (secName === 'conveyors') {
            success = await api.value?.appendConveyor(component as Conveyor) ?? false;
            controller.value['conveyors'].push(component as Conveyor);
        } else if (secName === 'groups') {
            success = await api.value?.appendGroup(component as Group) ?? false;
            controller.value['groups'].push(component as Group);
        } else if (secName === 'parts') {
            success = await api.value?.appendPart(component as Part) ?? false;
            controller.value['parts'].push(component as Part);
        }
        console.log('createComp', secName, component);
        if (success) {
            console.log(`created..`, controller.value[secName]);
        }
        
        return success; 
    }

    const updateComp = async (secName: ConfigListSectionName, idx: number, comp: Axis | Camera | Conveyor | Group | Part): Promise<boolean> => {
        let success = false;
        if (idx == -1) {
            console.error('Invalid index');
            return false;
        }

        if(!api.value) api.value = apiStore.getApiConnection();
        
        // Call the relevant ARCApi method
        if (secName === 'axes') {
            success = await api.value?.updateAxis(comp as Axis) ?? false;
        } else if (secName === 'cameras') {
            success = await api.value?.updateCamera(comp as Camera) ?? false;
        } else if (secName === 'conveyors') {
            success = await api.value?.updateConveyor(comp as Conveyor) ?? false;
        } else if (secName === 'groups') {
            success = await api.value?.updateGroup(comp as Group) ?? false;
        } else if (secName === 'parts') {
            success = await api.value?.updatePart(comp as Part) ?? false;
        }
        success = true;
        if (success) {
            controller.value[secName][idx] = comp;
            console.log('updateComp', secName, idx, comp);
        }
        return success; 
    }

    const removeComp = async (secName: ConfigListSectionName, idx: number): Promise<boolean> => {
        if (idx == -1) {
            console.error('Invalid index');
            return false;
        }
        if (idx != controller.value[secName].length - 1) {
            console.error('Only support removing last element.');
            return false;
        }

        if(!api.value) api.value = apiStore.getApiConnection();
        let success = false;
        // Call the relevant ARCApi method
        if (secName === 'axes') {
            success = await api.value?.removeLastAxis() ?? false;
        } else if (secName === 'cameras') {
            success = await api.value?.removeLastCamera() ?? false;
        } else if (secName === 'conveyors') {
            success = await api.value?.removeLastConveyor() ?? false;
        } else if (secName === 'groups') {
            success = await api.value?.removeLastGroup() ?? false;
        } else if (secName === 'parts') {
            success = await api.value?.removeLastPart() ?? false;
        }

        if (success) {
            controller.value[secName].splice(idx, 1);
        }
        return success; 
    }
    ///////////////////////////////////////////////////////////////////////////////////////////////

    const createAxis = (axis: Axis): Promise<boolean> => createComp('axes', axis);
    const createCamera = (camera: Camera): Promise<boolean> => createComp('cameras', camera);
    const createConveyor = (conveyor: Conveyor): Promise<boolean> => createComp('conveyors', conveyor);
    const createGroup = (group: Group): Promise<boolean> => createComp('groups', group);
    const createPart = (part: Part): Promise<boolean> => createComp('parts', part);


    const updateAxis = (idx: number, axis: Axis) => updateComp('axes', idx, axis);
    const updateCamera = (idx: number, camera: Camera) => updateComp('cameras', idx, camera);
    const updateConveyor = (idx: number, conveyor: Conveyor) => updateComp('conveyors', idx, conveyor);
    const updateGroup = (idx: number, group: Group) => updateComp('groups', idx, group);
    const updatePart = (idx: number, part: Part) => updateComp('parts', idx, part);
    
    // TODO: add update for ethercat and other non-list components
    
    const removeAxis = (idx: number) => removeComp('axes', idx);
    const removeCamera = (idx: number) => removeComp('cameras', idx);
    const removeConveyor = (idx: number) => removeComp('conveyors', idx);
    const removeGroup = (idx: number) => removeComp('groups', idx);
    const removePart = (idx: number) => removeComp('parts', idx);
    
    // Init network API call for ethercat master
    const initNetwork = async () => {
        console.log('initNetwork: ', networkInitDone); 
        if (networkInitDone.value) return true;
        if (api.value == null){ 
            console.error('API not initialized');
            return false;
        }

        const success  = await api.value.initNetwork() ?? false;  
        if (success) { networkInitDone.value = true; }
        
        return success;
    }
    const setNetworkMode = async (mode: 'op' | 'preOp') => {
        let success = false;

        if (api.value == null){
            console.error('API not initialized');
            // TODO: ideally we want to notify the component that the api is not initialized?
            // TODO: do we set success here or return false? check style guide?
            return false;
        }
        else success = await api.value.setNetworkMode(mode) ?? false;

        if (success) {
            networkModeOp.value = mode == 'op';
        }
        return success;
    }


    return {
        controller, 
        api,
        networkInitDone,
        networkModeOp,
        init,
        init_api,
        initNetwork,
        setNetworkMode,
        readConfig,
        writeConfig,
        getConfigFromKey,
        createAxis,
        createCamera,
        createConveyor,
        createGroup,
        createPart,
        updateAxis,
        updateCamera,
        updateConveyor,
        updateGroup,
        updatePart,
        removeAxis,
        removeCamera,
        removeConveyor,
        removeGroup,
        removePart,
    };
});
