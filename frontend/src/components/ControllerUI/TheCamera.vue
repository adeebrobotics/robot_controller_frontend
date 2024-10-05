<template>
  <div class="camera-manager">
    <h2>Camera Manager</h2>
    <button @click="addCamera">Add Camera</button>
    <div v-for="(camera, index) in cameras" :key="index" class="camera">
      <h3>Camera {{ index + 1 }}</h3>
      <div>
        <label for="id">ID: </label>
        <input v-model="camera.id" type="text" :id="'id-' + index" />
      </div>
      <div>
        <label for="exposure_time">Exposure Time (μs): </label>
        <input v-model.number="camera.exposure_time" type="number" :id="'exposure_time-' + index" />
      </div>
      <div>
        <label for="pixel_size">Pixel Size (μm): </label>
        <input v-model.number="camera.pixel_size" type="number" :id="'pixel_size-' + index" step="0.01" />
      </div>
      <div>
        <label for="focal_length">Focal Length (mm): </label>
        <input v-model.number="camera.focal_length" type="number" :id="'focal_length-' + index" step="0.1" />
      </div>
      <div>
        <label for="pos">Position: </label>
        <input v-model="camera.positionString" type="text" :id="'pos-' + index" @input="updatePosition(index)" />
      </div>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      cameras: []
    };
  },
  methods: {
    addCamera() {
      this.cameras.push({
        id: '',
        exposure_time: null,
        pixel_size: null,
        focal_length: null,
        pos: [0, 0, 0, 0, 0, 0],
        positionString: '0, 0, 0, 0, 0, 0'
      });
    },
    updatePosition(index) {
      this.cameras[index].pos = this.cameras[index].positionString.split(',').map(Number);
    }
  }
};
</script>

<style scoped>
.camera-manager {
  margin: 20px;
}
.camera {
  margin: 10px 0;
  padding: 10px;
  border: 1px solid #ccc;
}
.camera div {
  margin-bottom: 10px;
}
</style>
