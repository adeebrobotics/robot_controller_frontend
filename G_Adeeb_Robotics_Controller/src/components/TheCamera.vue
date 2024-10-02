<template>
  <div class="camera">
    <h3>Camera {{ cameraId }}</h3>
    <label for="resolution">Resolution: </label>
    <input v-model="resolution" type="text" id="resolution" />
    <label for="fps">FPS: </label>
    <input v-model="fps" type="number" id="fps" />
  </div>
</template>

<script>
export default {
  props: {
    cameraId: {
      type: Number,
      required: true
    }
  },
  data() {
    return {
      resolution: "1920x1080",
      fps: 30
    };
  }
};
</script>

<style scoped>
.camera {
  margin: 10px 0;
}
</style>
