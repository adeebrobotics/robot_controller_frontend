<template>
  <div class="camera-manager">
    <h2>Camera Manager</h2>
    <Button label="Add Camera" @click="addCamera" />
    <div v-for="(camera, index) in cameras" :key="index" class="camera">
      <h3>Camera {{ index + 1 }}</h3>
      <div>
        <label :for="'id-' + index">ID: </label>
        <InputText v-model="camera.id" :id="'id-' + index" />
      </div>
      <div>
        <label :for="'exposure_time-' + index">Exposure Time (μs): </label>
        <InputNumber v-model="camera.exposure_time" :id="'exposure_time-' + index" mode="decimal" />
      </div>
      <div>
        <label :for="'pixel_size-' + index">Pixel Size (μm): </label>
        <InputNumber v-model="camera.pixel_size" :id="'pixel_size-' + index" mode="decimal" :step="0.01" />
      </div>
      <div>
        <label :for="'focal_length-' + index">Focal Length (mm): </label>
        <InputNumber v-model="camera.focal_length" :id="'focal_length-' + index" mode="decimal" :step="0.1" />
      </div>
      <div>
        <label :for="'pos-' + index">Position: </label>
        <InputText v-model="camera.positionString" :id="'pos-' + index" @input="updatePosition(index)" />
      </div>
    </div>
  </div>
</template>

<script>
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';

export default {
  components: {
    Button,
    InputText,
    InputNumber
  },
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
