<template>
  <div class="part-manager">
    <h2>Part Manager</h2>
    <Button label="Add Part" @click="addPart" />
    <div v-for="(part, index) in parts" :key="index" class="part">
      <h3>Part {{ index + 1 }}</h3>
      <div>
        <label :for="'width-' + index">Width (mm): </label>
        <InputNumber v-model.number="part.width" :id="'width-' + index" mode="decimal" :step="0.1" />
      </div>
      <div>
        <label :for="'length-' + index">Length (mm): </label>
        <InputNumber v-model.number="part.length" :id="'length-' + index" mode="decimal" :step="0.1" />
      </div>
      <div>
        <label :for="'height-' + index">Height (mm): </label>
        <InputNumber v-model.number="part.height" :id="'height-' + index" mode="decimal" :step="0.1" />
      </div>
      <div>
        <label :for="'mass-' + index">Mass (Kg): </label>
        <InputNumber v-model.number="part.mass" :id="'mass-' + index" mode="decimal" :step="0.001" />
      </div>
      <div>
        <label :for="'inertia_zz-' + index">Inertia Zz (Kg.mm<sup>2</sup>): </label>
        <InputNumber v-model.number="part.inertia_zz" :id="'inertia_zz-' + index" mode="decimal" :step="0.1" />
      </div>
      <div>
        <label :for="'label-' + index">Label: </label>
        <SelectButton v-model="part.label" :options="labelOptions" :id="'label-' + index" 
          optionLabel="label" optionValue="value"/>
      </div>
      <div>
        <label :for="'max_linear_error-' + index">Max Linear Error (%): </label>
        <InputNumber v-model.number="part.max_linear_error" :id="'max_linear_error-' + index" mode="decimal" :step="0.1" />
      </div>
    </div>
  </div>
</template>

<script>
import Button from 'primevue/button';
import InputNumber from 'primevue/inputnumber';
import SelectButton from 'primevue/selectbutton';

export default {
  components: {
    Button,
    InputNumber,
    SelectButton
  },
  data() {
    return {
      parts: [],
      labelOptions: [
        { label: 'None', value: '' },
        { label: 'Alphabetic', value: 'alphabetic' },
        { label: 'Alphanumeric', value: 'alphanumeric' },
        { label: 'Text', value: 'text' }
      ]
    };
  },
  methods: {
    addPart() {
      this.parts.push({
        width: 54.0,
        length: 70.0,
        height: 0.0,
        mass: 0.100,
        inertia_zz: 1.0,
        label: 'alphabetic',
        max_linear_error: 15.0
      });
    }
  }
};
</script>

<style scoped>
.part-manager {
  margin: 20px;
}
.part {
  margin: 10px 0;
  padding: 10px;
  border: 1px solid #ccc;
}
.part div {
  margin-bottom: 10px;
}
</style>
