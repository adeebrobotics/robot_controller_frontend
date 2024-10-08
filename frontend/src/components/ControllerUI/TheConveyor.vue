<template>
  <div class="conveyor-manager">
    <span class="flex w-full justify-between">
    <h2>Conveyor Manager</h2>
    <Button label="Add Conveyor" @click="addConveyor" />
    </span>
    <div v-for="(conveyor, index) in conveyors" :key="index" class="conveyor">
      <h3>Conveyor {{ index + 1 }}</h3>
      <div class="form-grid">
        <div class="form-group">
          <label :for="'width-' + index">Width (mm): </label>
          <InputNumber v-model="conveyor.width" :id="'width-' + index" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label :for="'length-' + index">Length (mm): </label>
          <InputNumber v-model="conveyor.length" :id="'length-' + index" mode="decimal" :step="0.1" />
      </div>
      <div class="form-group">
        <label :for="'cam_idx_vec-' + index">Camera Indices: </label>
        <InputText v-model="conveyor.cam_idx_vec" :id="'cam_idx_vec-' + index" @input="updateCameraIndices(index)" />
      </div>
      <div class="form-group">
        <label :for="'pos-' + index">Position: </label>
        <InputText v-model="conveyor.positionString" :id="'pos-' + index" @input="updatePosition(index)" />
      </div>
    </div>
    </div>
  </div>
</template>

<script>
import Button from 'primevue/button';
import InputNumber from 'primevue/inputnumber';
import InputText from 'primevue/inputtext';

export default {
  components: {
    Button,
    InputNumber,
    InputText
  },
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
