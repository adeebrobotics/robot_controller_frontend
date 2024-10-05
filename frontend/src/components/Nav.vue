<script setup>
import { ref } from 'vue';
import Menubar from 'primevue/menubar';
// import 'primevue/resources/themes/saga-blue/theme.css';
// import 'primevue/resources/primevue.min.css';
// import 'primeicons/primeicons.css';

const items = ref([
    { label: 'Solutions', to: '/solutions' },
    { label: 'Team', to: '/team' },
    { label: 'Contact us', to: '/contact' },
    { label: 'Controller UI', to: '/controllerui' }
]);
</script>

<template>
    <!-- <div class="flex items-right gap-8"> -->
        <Menubar :model="items" class="p-menubar navbar-top w-full lg:w-auto"/>
        <!-- <span class="hidden lg:block">|</span>
        <div class="flex gap-4 text items-center">
            <router-link to="/search">
                <i class="flex items-center justify-center bg-black text-white rounded-full w-[35px] h-[35px] bi bi-search"></i>
            </router-link>
            <router-link to="/bag">
                <i class="flex items-center justify-center bg-black text-white rounded-full w-[35px] h-[35px] bi bi-bag"></i>
            </router-link>
            <router-link to="/profile" class="text-2xl">
                <i class="flex items-center justify-center bg-black text-white rounded-full w-[35px] h-[35px] bi bi-person"></i>
            </router-link>
        </div> -->
    <!-- </div> -->
</template>

<style scoped>
.navbar-top {
    justify-content: right;
}
</style>