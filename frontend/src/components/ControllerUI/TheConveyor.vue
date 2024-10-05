<template>
  <div class="conveyor-manager">
    <h2>Conveyor Manager</h2>
    <button @click="addConveyor">Add Conveyor</button>
    <div v-for="(conveyor, index) in conveyors" :key="index" class="conveyor">
      <h3>Conveyor {{ index + 1 }}</h3>
      <div>
        <label for="width">Width (mm): </label>
        <input v-model.number="conveyor.width" type="number" :id="'width-' + index" step="0.1" />
      </div>
      <div>
        <label for="length">Length (mm): </label>
        <input v-model.number="conveyor.length" type="number" :id="'length-' + index" step="0.1" />
      </div>
      <div>
        <label for="cam_idx_vec">Camera Indices: </label>
        <input v-model="conveyor.cam_idx_vec" type="text" :id="'cam_idx_vec-' + index" @input="updateCameraIndices(index)" />
      </div>
      <div>
        <label for="pos">Position: </label>
        <input v-model="conveyor.positionString" type="text" :id="'pos-' + index" @input="updatePosition(index)" />
      </div>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      conveyors: []
    };
  },
  methods: {
    addConveyor() {
      this.conveyors.push({
        width: 300.0,
        length: 1030.0,
        cam_idx_vec: [0],
        pos: [-530.0, -160.0, 820.0, 0.0, 0.0, 0.5],
        positionString: '-530.0, -160.0, 820.0, 0.0, 0.0, 0.5'
      });
    },
    updatePosition(index) {
      this.conveyors[index].pos = this.conveyors[index].positionString.split(',').map(Number);
    },
    updateCameraIndices(index) {
      this.conveyors[index].cam_idx_vec = this.conveyors[index].cam_idx_vec.split(',').map(Number);
    }
  }
};
</script>

<style scoped>
.conveyor-manager {
  margin: 20px;
}
.conveyor {
  margin: 10px 0;
  padding: 10px;
  border: 1px solid #ccc;
}
.conveyor div {
  margin: 0;
}
</style>
