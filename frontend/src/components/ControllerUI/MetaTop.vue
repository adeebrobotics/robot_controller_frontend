<script setup>
import { ref, computed } from 'vue';
import Menubar from 'primevue/menubar';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import MetaConnectionSettings from './MetaConnectionSettings.vue';

</script>

<template>
    <div class="meta-settings h-20 p-4 bg-white w-full max-w-7xl mx-auto shadow-md flex justify-between">
        <!-- <MetaConnectionSettings/> -->
        <!-- <h2 class="settings-title">Settings</h2> -->
        <MetaConnectionSettings/>
    </div>
</template>