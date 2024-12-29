<template>
    <div class="flex flex-col rounded p-2 gap-4">
        <div class="text-lg font-semibold">Jog Controls</div>
        
        <div class="grid grid-cols-3 gap-4">
            <!-- Translation Controls -->
            <div class="col-span-3 p-4 border rounded-lg">
                <div class="text-sm mb-2">Translation</div>
                <div class="grid grid-cols-3 gap-2 relative">
                    <!-- X Axis -->
                    <Button class="col-start-3 row-start-2" @click="jog('X', 1)">
                        <i class="pi pi-arrow-right" />
                        <span class="ml-1">+X</span>
                    </Button>
                    <Button class="col-start-1 row-start-2" @click="jog('X', -1)">
                        <i class="pi pi-arrow-left" />
                        <span class="ml-1">-X</span>
                    </Button>
                    
                    <!-- Y Axis -->
                    <Button class="col-start-2 row-start-1" @click="jog('Z', -1)">
                        <i class="pi pi-arrow-up" />
                        <span class="ml-1">-Z</span>
                    </Button>
                    <Button class="col-start-2 row-start-3" @click="jog('Z', 1)">
                        <i class="pi pi-arrow-down" />
                        <span class="ml-1">+Z</span>
                    </Button>
                    
                    <!-- Z Axis -->
                    <Button class="col-start-3 row-start-1" @click="jog('Y', -1)">
                        <i class="pi pi-arrow-up-right" />
                        <span class="ml-1">-Y</span>
                    </Button>
                    <Button class="col-start-1 row-start-3" @click="jog('Y', 1)">
                        <i class="pi pi-arrow-down-left" />
                        <span class="ml-1">+Y</span>
                    </Button>
                </div>
            </div>

            <!-- Rotation Controls -->
            <div class="col-span-3 p-4 border rounded-lg">
                <div class="text-sm mb-2">Rotation</div>
                <div class="grid grid-cols-3 gap-2 relative">
                    <!-- Rx -->
                    <Button class="col-start-3 row-start-2" @click="jog('Rx', 1)">
                        <i class="pi pi-replay" />
                        <span class="ml-1">+Rx</span>
                    </Button>
                    <Button class="col-start-1 row-start-2" @click="jog('Rx', -1)">
                        <i class="pi pi-refresh" />
                        <span class="ml-1">-Rx</span>
                    </Button>
                    
                    <!-- Ry -->
                    <Button class="col-start-2 row-start-1" @click="jog('Rz', -1)">
                        <i class="pi pi-replay" />
                        <span class="ml-1">-Rz</span>
                    </Button>
                    <Button class="col-start-2 row-start-3" @click="jog('Rz', 1)">
                        <i class="pi pi-refresh" />
                        <span class="ml-1">+Rz</span>
                    </Button>
                    
                    <!-- Rz -->
                    <Button class="col-start-3 row-start-1" @click="jog('Ry', -1)">
                        <i class="pi pi-replay" />
                        <span class="ml-1">-Ry</span>
                    </Button>
                    <Button class="col-start-1 row-start-3" @click="jog('Ry', 1)">
                        <i class="pi pi-refresh" />
                        <span class="ml-1">+Ry</span>
                    </Button>
                </div>
            </div>
        </div>

        <div class="flex flex-col gap-4 p-4 border rounded-lg">
            <div class="flex items-center gap-2">
                <span class="flex items-center gap-1">
                    <span class="mr-4">Group Servo</span>
                    <span class="text-sm" :class="{ 'text-gray-400': groupServo, 'text-red-500': !groupServo }">OFF</span>
                    <ToggleSwitch v-model="groupServo" />
                    <span class="text-sm" :class="{ 'text-green-500': groupServo, 'text-gray-400': !groupServo }">ON</span>
                </span>
                
            </div>

            <div class="flex gap-4 mt-2">
                <FloatLabel variant="on">
                    <InputNumber  class="jb_inpnum200" id="jp_linearDistance" v-model="linearDistance" 
                    />
                    <label for="linearDistance">Linear Distance (mm)</label>
                </FloatLabel>

                <FloatLabel variant="on">
                    <InputNumber class="jb_inpnum200" id="jp_rotationalDistance" v-model="rotationalDistance"
                    />
                    <label for="rotationalDistance">Rotational Distance (deg)</label>
                </FloatLabel>
            </div>
        </div>

        <div class="flex flex-col gap-4 p-4 border rounded-lg">
            <span class="text-sm font-semibold">Jog Values</span>
            <div class="flex flex-col gap-2">
                <div v-for="axis in axes" :key="axis" class="flex items-center gap-2">
                    <span class="w-6">{{ axis }}</span>
                    <InputNumber id="jp_jogValue" v-model="jogValues[axis]" 
                        :minFractionDigits="0"
                        :maxFractionDigits="2"
                        :useGrouping="false"
                    />
                    <Slider v-model="jogValues[axis]" 
                        class="flex-grow"
                        :min="-180"
                        :max="180"
                        :step="0.1"
                    />
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import Button from 'primevue/button';
import ToggleSwitch from 'primevue/toggleswitch';
import InputNumber from 'primevue/inputnumber';
import FloatLabel from 'primevue/floatlabel';
import IftaLabel from 'primevue/iftalabel';
import Slider from 'primevue/slider';

const groupServo = ref(false);
const linearDistance = ref(0);
const rotationalDistance = ref(0);
const axes = ['X', 'Y', 'Z', 'Rx', 'Ry', 'Rz'];
const jogValues = ref({
    X: 0,
    Y: 0,
    Z: 0,
    Rx: 0,
    Ry: 0,
    Rz: 0
});

const updateJogValue = (axis: string, value: number) => {
    jogValues.value[axis] = value;
};

const jog = (axis: string, direction: number) => {
    // TODO: Implement jogging logic
    console.log(`Jogging ${axis} in direction ${direction}`);
};
</script>

<style scoped>
/* :deep(.p-button) {
    min-width: 3rem;
    height: 3rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
} */

/* :deep(.p-button .pi) {
    font-size: 1rem;
} */

:deep(#jp_jogValue .p-inputnumber-input) {
    /* TODO: is there a better way to add a width to the number input? */
    width: 100px;
}

:deep(#jp_linearDistance .p-inputnumber-input) {
    width: 170px;
}

:deep(#jp_rotationalDistance .p-inputnumber-input) {
    width: 170px;
}

</style>