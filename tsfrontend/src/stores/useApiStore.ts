import { defineStore } from 'pinia';
import ARCApi from '@/services/arc_api';
import { computed, ref } from 'vue';

export const useApiStore = defineStore('api', () => {
    let api: ARCApi | null = null;
    const connected = ref(false);
    const baseUrl = computed(() => { return api?.baseUrl ?? ''});

    async function connect(ip: string, port: number) {
        api = new ARCApi(ip, port);
        connected.value = await api.connect(); // Initialize connection
        return connected.value;
    };

    const getData = async (endpoint: string) => {
        if (!api) {
            throw new Error('API not initialized. Call connect first.');
        }
        return await api.getData(endpoint);
    };

    const postData = async (endpoint: string, data: any) => {
        if (!api) {
            throw new Error('API not initialized. Call connect first.');
        }
        return await api.postData(endpoint, data);
    };

    return {
        baseUrl,
        connect,
        getData,
        postData,
    };
});

