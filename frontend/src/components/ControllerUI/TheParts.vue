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

<template>
  <div class="part-manager">
    <span class="flex w-full justify-between">
      <h2>Part Manager</h2>
      <Button label="Add Part" @click="addPart" />
    </span>
    <div v-for="(part, index) in parts" :key="index" class="part">
      <h3>Part {{ index + 1 }}</h3>
      <div class="form-grid">
        <div class="form-group">
          <label :for="'width-' + index">Width (mm): </label>
          <InputNumber v-model.number="part.width" :id="'width-' + index" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label :for="'length-' + index">Length (mm): </label>
          <InputNumber v-model.number="part.length" :id="'length-' + index" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label :for="'height-' + index">Height (mm): </label>
          <InputNumber v-model.number="part.height" :id="'height-' + index" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label :for="'mass-' + index">Mass (Kg): </label>
          <InputNumber v-model.number="part.mass" :id="'mass-' + index" mode="decimal" :step="0.001" />
        </div>
        <div class="form-group">
          <label :for="'inertia_zz-' + index">Inertia Zz (Kg.mm<sup>2</sup>): </label>
          <InputNumber v-model.number="part.inertia_zz" :id="'inertia_zz-' + index" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label :for="'label-' + index">Label: </label>
          <SelectButton v-model="part.label" :options="labelOptions" :id="'label-' + index" 
            optionLabel="label" optionValue="value"/>
        </div>
        <div class="form-group">
          <label :for="'max_linear_error-' + index">Max Linear Error (%): </label>
          <InputNumber v-model.number="part.max_linear_error" :id="'max_linear_error-' + index" mode="decimal" :step="0.1" />
        </div>
      </div>
    </div>
  </div>
</template>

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
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr; /* Two columns */
  gap: 10px; /* Space between grid items */
}

.form-group {
  display: flex;
  flex-direction: column; /* Stack label and input vertically */
}
</style>
