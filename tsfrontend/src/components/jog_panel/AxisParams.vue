<template>
    <div class="axis-params p-2 border rounded mb-2">
        <div class="flex gap-2 mb-3">
            <span class="flex items-center gap-2">
                SERVO 
                <span class="flex items-center gap-1">
                    <span class="text-sm">OFF</span>
                    <ToggleSwitch class=""
                        v-model="isServoOn" 
                        @click="toggleServo"
                    />
                    <span class="text-sm">ON</span>
                </span>
            </span>
            <span class="gap-2 flex items-center]">
                <FloatLabel variant="on">
                    <InputNumber id="distance" v-model="distance"
                    />
                    <label for="distance">Distance</label>
                </FloatLabel>
                <Select class=""
                    v-model="selectedUnit"
                    :options="unitOptions"
                    optionLabel="label"
                    optionValue="value" />
            </span>
        </div>

        <div class="flex items-center gap-2 mb-3">
            <Button class="p-button-sm" @click="decrementLimit">-</Button>
            <Slider v-model="scrollValue" :min="minLimit" :max="maxLimit" class="flex-grow" />
            <Button class="p-button-sm" @click="incrementLimit">+</Button>
        </div>

        <!-- <div class="flex items-center justify-between mb-3">
            <div>
                <span class="text-sm">Min. limit tics/deg</span>
                <InputNumber v-model="minLimit" />
            </div>
            <div>
                <span class="text-sm">Max. limit tics/deg</span>
                <InputNumber v-model="maxLimit" />
            </div>
        </div> -->

        <div class="flex items-center justify-between">
            <FloatLabel variant="in" class="">
                <InputNumber v-model="actualValue" readonly />
                <label for="actualValue">Actual Value</label>
            </FloatLabel>
            <div class="flex items-center gap-2 align-right">
                <Button @click="setZeroAxis">Zero Axis</Button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, defineProps } from 'vue';
import Button from 'primevue/button';
import FloatLabel from 'primevue/floatlabel';
import ToggleSwitch from 'primevue/toggleswitch';
import InputNumber from 'primevue/inputnumber';
import InputText from 'primevue/inputtext';
import Select from 'primevue/select';
import Slider from 'primevue/slider';

const props = defineProps<{
    axis: {
        name: string;
        label: string;
        position: number;
    }
}>();

const isServoOn = ref(false);
const distance = ref(0);
const selectedUnit = ref('degrees');
const unitOptions = [
    { label: 'Encoder tics', value: 'tics' },
    { label: 'Degrees', value: 'degrees' }
];

const minLimit = ref(-1000);
const maxLimit = ref(1000);
const scrollValue = ref(0);
const actualValue = ref(props.axis.position);

const toggleServo = () => {
    // isServoOn.value = !isServoOn.value;
};

const incrementLimit = () => {
    scrollValue.value = Math.min(scrollValue.value + distance.value, maxLimit.value);
};

const decrementLimit = () => {
    scrollValue.value = Math.max(scrollValue.value - distance.value, minLimit.value);
};

const setZeroAxis = () => {
    // TODO: Implement zero axis setting
};
</script>

<style scoped>

/* :deep(.p-button) {
    padding: 0.5rem 1rem;
}

:deep(.p-button-sm) {
    padding: 0.25rem 0.5rem;
}

:deep(.p-inputnumber-input) {
    width: 100%;
} 
*/
</style>