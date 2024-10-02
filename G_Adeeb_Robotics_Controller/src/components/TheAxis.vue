<template>
  <div class="axis">
    <h3>Axis {{ axisId }}</h3>
    <label for="position">Position: </label>
    <input v-model="position" type="number" id="position" />
    <label for="speed">Speed: </label>
    <input v-model="speed" type="number" id="speed" />
  </div>
</template>

<script>
export default {
  props: {
    axisId: {
      type: Number,
      required: true
    }
  },
  data() {
    return {
      position: 0,
      speed: 0
    };
  }
};
</script>

<style scoped>
.axis {
  margin: 10px 0;
}
</style>
