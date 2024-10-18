import { defineStore } from 'pinia';
import ARCApi from '@/services/arc_api';
import { computed, ref } from 'vue';

export const useApiStore = defineStore('api', () => {
    let api: ARCApi | null = null;
    const connected = ref(false);
    const baseUrl = computed(() => { return api?.baseUrl ?? ''});

    const connect = async (ip: string, port: number) => {
        api = new ARCApi(ip, port);
        connected.value = await api.connect(); // Initialize connection
        return connected.value;
    };

    // This way the api instance will always be ARCApi class, not null
    const getApiConnection = (): ARCApi => { 
        if (api && connected.value) { return api; } 
        else throw new Error('API not initialized. Call connect first.');
    };

    return {
        baseUrl,
        connect,
        getApiConnection,
    };
});

