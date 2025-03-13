<template>
    <div class="sim-buttons p-2">
        <!-- <Button @click="playSim()" class="mr-2" label="Play" /> -->
        <Button @click="connect()" class="mr-2" label="Connect to Server" />
    </div>
    <div ref="container" class="canvas-container">
        <div class="arrow-container"></div>
    </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef } from 'vue';
import { Sim3DPainter } from '@/services/3dsim_painter';
import Button from 'primevue/button';

const container = shallowRef<HTMLDivElement>();
const painter = shallowRef<Sim3DPainter>();

onMounted(() => {
    if (!container.value) return;
    
    // TODO: maybe it's better to NOT pass the container here? make th
    painter.value = new Sim3DPainter(container.value);
    painter.value.init(container.value);
});

onUnmounted(() => {
    painter.value?.dispose();
});

function playSim() {
    painter.value?.playSim();
}

function connect() {
    painter.value?.connect();
}
</script>

<style scoped>
.canvas-container {
    width: 100%;
    height: 100%;
    position: relative;
    min-height: 400px;
    max-height: 100%;
}

.arrow-container {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 1;
    pointer-events: none;
}

.sim-buttons {
    margin-bottom: 10px;
}
</style>