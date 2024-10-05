<template>
  <div class="axis-manager">
    <h3>Axis Manager</h3>
    <Button label="Add Axis" @click="addAxis" />
    <div v-for="(axis, index) in axes" :key="index" class="axis-item">
      <h4>Axis {{ axis.id }}</h4>
      <div>
        <label>Encoder Resolution:</label>
        <InputNumber v-model="axis.encoderResolution" mode="decimal" :step="1" />
      </div>
      <div>
        <label>Gear Ratio:</label>
        <InputNumber v-model="axis.gearRatio" mode="decimal" :step="0.1" />
      </div>
      <div>
        <label>Direction:</label>
        <Dropdown v-model="axis.direction" :options="directionOptions" optionLabel="label" optionValue="value" />
      </div>
      <div>
        <label>Network Index:</label>
        <InputNumber v-model="axis.networkIndex" mode="decimal" :step="1" />
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue';
import Button from 'primevue/button';
import InputNumber from 'primevue/inputnumber';
import Dropdown from 'primevue/dropdown';

export default {
  components: {
    Button,
    InputNumber,
    Dropdown
  },
  setup() {
    const axes = ref([]);
    const directionOptions = [
      { label: 'Straight', value: 'straight' },
      { label: 'Reverse', value: 'reverse' }
    ];

    const addAxis = () => {
      const newAxisId = axes.value.length;
      axes.value.push({
        id: newAxisId,
        encoderResolution: 0,
        gearRatio: 1,
        direction: 'straight',
        networkIndex: 0
      });
    };

    return {
      axes,
      directionOptions,
      addAxis
    };
  }
}
</script>

<style scoped>
.axis-manager {
  margin: 20px;
}
.axis-item {
  border: 1px solid #ccc;
  padding: 10px;
  margin-top: 10px;
}
</style>
