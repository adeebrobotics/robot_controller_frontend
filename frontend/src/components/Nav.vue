<script setup>
import { ref } from 'vue';
import Menubar from 'primevue/menubar';
// import 'primevue/resources/themes/saga-blue/theme.css';
// import 'primevue/resources/primevue.min.css';
// import 'primeicons/primeicons.css';

const items = ref([
    { label: 'Solutions', route: '/solutions' },
    { label: 'Team', route: '/team' },
    { label: 'Contact us', route: '/contact' },
    { label: 'Controller UI', route: '/controllerui' }
]);
</script>

<template>
        <Menubar :model="items"  class="p-menubar navbar-top w-full lg:w-auto">
            <template #item="{ item, props, hasSubmenu }">
                <router-link v-if="item.route" v-slot="{ href, navigate }" :to="item.route" custom>
                    <a v-ripple :href="href" v-bind="props.action" @click="navigate">
                        <span :class="item.icon" />
                        <span class="ml-2">{{ item.label }}</span>
                    </a>
                </router-link>
                <!-- <a v-else v-ripple :href="item.url" :target="item.target" v-bind="props.action">
                    <span :class="item.icon" />
                    <span class="ml-2">{{ item.label }}</span>
                </a> -->
            </template>
        </Menubar>
</template>

<style scoped>
.navbar-top {
    justify-content: right;
}
</style>