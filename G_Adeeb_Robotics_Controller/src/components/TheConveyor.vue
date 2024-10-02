<template>
  <div class="conveyor">
    <h3>Conveyor {{ conveyorId }}</h3>
    <label for="length">Length: </label>
    <input v-model="length" type="number" id="length" />
    <label for="speed">Speed: </label>
    <input v-model="speed" type="number" id="speed" />
  </div>
</template>

<script>
export default {
  props: {
    conveyorId: {
      type: Number,
      required: true
    }
  },
  data() {
    return {
      length: 100,
      speed: 1
    };
  }
};
</script>

<style scoped>
.conveyor {
  margin: 10px 0;
}
</style>
