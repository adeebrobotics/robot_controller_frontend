<template>
  <div class="part-manager">
    <h2>Part Manager</h2>
    <button @click="addPart">Add Part</button>
    <div v-for="(part, index) in parts" :key="index" class="part">
      <h3>Part {{ index + 1 }}</h3>
      <div>
        <label for="width">Width (mm): </label>
        <input v-model.number="part.width" type="number" :id="'width-' + index" step="0.1" />
      </div>
      <div>
        <label for="length">Length (mm): </label>
        <input v-model.number="part.length" type="number" :id="'length-' + index" step="0.1" />
      </div>
      <div>
        <label for="height">Height (mm): </label>
        <input v-model.number="part.height" type="number" :id="'height-' + index" step="0.1" />
      </div>
      <div>
        <label for="mass">Mass (Kg): </label>
        <input v-model.number="part.mass" type="number" :id="'mass-' + index" step="0.001" />
      </div>
      <div>
        <label for="inertia_zz">Inertia Zz (Kg.mm^2): </label>
        <input v-model.number="part.inertia_zz" type="number" :id="'inertia_zz-' + index" step="0.1" />
      </div>
      <div>
        <label for="label">Label: </label>
        <select v-model="part.label" :id="'label-' + index">
          <option value="">None</option>
          <option value="alphabetic">Alphabetic</option>
          <option value="alphanumeric">Alphanumeric</option>
          <option value="text">Text</option>
        </select>
      </div>
      <div>
        <label for="max_linear_error">Max Linear Error (%): </label>
        <input v-model.number="part.max_linear_error" type="number" :id="'max_linear_error-' + index" step="0.1" />
      </div>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      parts: []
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
        label: "alphabetic",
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
