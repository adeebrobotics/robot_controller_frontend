import { defineStore } from 'pinia';
import ARCApi from '@/services/arc_api';
import { computed, ref } from 'vue';

export const useApiStore = defineStore('api', () => {
    let api: ARCApi | null = null;
    const connected = ref(false);
    const connecting = ref(false);
    
    const baseUrl = computed(() => { return api?.baseUrl ?? ''});

    const connect = async (ip: string, port: number) => {
        if(api?.simulationMode){
            api = new ARCApi('localhost', 5000);
            connected.value = true;
            return true;
        }
        api = new ARCApi(ip, port);
        connecting.value = true;
        connected.value = await api.connect();
        connecting.value = false;
        return connected.value;
    };

    const simulate = (val: boolean = true) => {
        if (!api) {
            api = new ARCApi('localhost', 5000);
        }
        api.simulationMode = val;
    };

    const simulationMode = computed(() => { return api?.simulationMode ?? false });

    // This way the api instance will always be ARCApi class, not null
    const getApiConnection = (): ARCApi => {
        if (api && api.simulationMode) { return api; } 
        if (api && connected.value) { return api; } 
        else throw new Error('API not initialized. Call connect first.');
    };

    /**
     * Get the current robot positions for a specific group
     * @param grpIdx The index of the group to get positions for
     * @returns A tuple containing [jointPositions, worldPositions] where each position is a 4-vector [x,y,z,rz]
     */
    const getRobotPos = async (grpIdx: number): Promise<[number[], number[]]> => {
        return getApiConnection().getRobotPos(grpIdx);
    };

    return {
        connected,
        connecting,
        baseUrl,
        connect,
        getApiConnection,
        getRobotPos,
        simulate,
        simulationMode
    };
});
