<template>
  <div class="delta-robot">
    <h3>Delta Robot {{ robotId }}</h3>
    <label for="grip-strength">Grip Strength: </label>
    <input v-model="gripStrength" type="number" id="grip-strength" />
    <label for="speed">Speed: </label>
    <input v-model="speed" type="number" id="speed" />
  </div>
</template>

<script>
export default {
  props: {
    robotId: {
      type: Number,
      required: true
    }
  },
  data() {
    return {
      gripStrength: 50,
      speed: 1
    };
  }
};
</script>

<style scoped>
.delta-robot {
  margin: 10px 0;
}
</style>
