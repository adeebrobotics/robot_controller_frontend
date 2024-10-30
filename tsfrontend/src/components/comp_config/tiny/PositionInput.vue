<template>
  <div class="position-input-group">
    <label class="input-label">Coordinates:</label>
    <InputGroup>
      <InputNumber
        v-for="(coordinate, index) in coordinates"
        :key="index"
        v-model="coordinates[index]"
        placeholder="0"
        class="coordinate-input"
        :disabled="!props.editEnabled"
        maxlength="5"
        :style="{ maxWidth: '64px' }"
      />
    </InputGroup>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import InputNumber from 'primevue/inputnumber';
import InputGroup from 'primevue/inputgroup';

const props = defineProps<{
  coordinates: number[];
  editEnabled: boolean;
}>();

// Create a reactive array to hold the coordinates
const coordinates = ref<number[]>(props.coordinates);
watch(() => props.coordinates, (newValue) => {
  coordinates.value = newValue;
});
// const emit = defineEmits<{
//   (e: 'update:coords', value: number[]): void;
// }>();

// const updateCoordinates = (index: number, value: number) => {
//   coordinates.value[index] = value;
//   emit('update:coords', coordinates.value); // Emit the updated coordinates
// };

</script>

<style scoped>
.position-input-group {
  display: flex;
  flex-direction: column;
  margin: 1rem 0;
}

.input-label {
  margin-bottom: 0.5rem;
  font-weight: bold;
}

.coordinate-input {
  width: 60px; /* Set a fixed width for inputs */
}
</style>
