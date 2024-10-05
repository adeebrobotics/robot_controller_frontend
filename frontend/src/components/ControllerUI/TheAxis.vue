<template>
  <div class="axis-manager">
    <h3>Axis Manager</h3>
    <button @click="addAxis">Add Axis</button>
    <div v-for="(axis, index) in axes" :key="index" class="axis-item">
      <h4>Axis {{ axis.id }}</h4>
      <div>
        <label>Encoder Resolution:</label>
        <input v-model.number="axis.encoderResolution" type="number">
      </div>
      <div>
        <label>Gear Ratio:</label>
        <input v-model.number="axis.gearRatio" type="number">
      </div>
      <div>
        <label>Direction:</label>
        <select v-model="axis.direction">
          <option value="straight">Straight</option>
          <option value="reverse">Reverse</option>
        </select>
      </div>
      <div>
        <label>Network Index:</label>
        <input v-model.number="axis.networkIndex" type="number">
      </div>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      axes: []
    }
  },
  methods: {
    addAxis() {
      const newAxisId = this.axes.length;
      this.axes.push({
        id: newAxisId,
        encoderResolution: 0,
        gearRatio: 1,
        direction: 'straight',
        networkIndex: 0
      });
    }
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
