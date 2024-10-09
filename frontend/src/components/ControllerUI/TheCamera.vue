<script setup>
import { ref, watch, onMounted } from 'vue';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import ConfirmDialog from 'primevue/confirmdialog';
import { useConfirm } from "primevue/useconfirm";
import { controllerStore } from '@/stores/controller_store';

const confirm = useConfirm();
const store = controllerStore();
const showCameraInfo = ref(false);
const shownCameraInfo = ref(null);
const state = ref('show'); // 'show', 'new', 'update', used to determine which buttons to show

const _newCamera = {
  id: '',
  exposure_time: null,
  pixel_size: null,
  focal_length: null,
  pos: [0, 0, 0, 0, 0, 0],
};

const props = defineProps({ selectedComp: Object });

// Confirm removal dialog
const conf_remove = () => {
    confirm.require({
        message: 'Remove this camera?',
        header: 'Confirmation',
        icon: 'pi pi-exclamation-triangle',
        rejectProps: {
            label: 'Cancel',
            severity: 'secondary',
            outlined: true
        },
        acceptProps: {
            label: 'Remove'
        },
        accept: () => { removeCamera(); },
        reject: () => { }
    });
};

// Confirm update dialog
const conf_update = () => {
    confirm.require({
        message: 'Update the camera with new data?',
        header: 'Confirmation',
        icon: 'pi pi-exclamation-triangle',
        rejectProps: {
            label: 'Cancel',
            severity: 'secondary',
            outlined: true
        },
        acceptProps: {
            label: 'Update'
        },
        accept: () => { updateCamera(); },
        reject: () => { }
    });
};

const updateShownCamera = (cameraInfo) => {
  if (cameraInfo?.type !== 'Camera') return;
  var tmp = JSON.parse(JSON.stringify(cameraInfo));
  if(tmp?.label === 'Cameras') {
    shownCameraInfo.value = null;
    showCameraInfo.value = false;
  } else {
    shownCameraInfo.value = tmp;
    showCameraInfo.value = true;
    state.value = 'show';
  }
};

watch(() => props.selectedComp, (newValue) => {
  updateShownCamera(newValue);
});

const showAddCamera = () => {
  shownCameraInfo.value = JSON.parse(JSON.stringify(_newCamera));
  showCameraInfo.value = true;
  state.value = 'new';
};

const cancel = () => {
  shownCameraInfo.value = null;
  showCameraInfo.value = false;
};

const addCamera = () => {
  var tmp = JSON.parse(JSON.stringify(shownCameraInfo.value));
  tmp['type'] = 'Camera';
  store.addComp(tmp);
  shownCameraInfo.value = null;
  showCameraInfo.value = false;
};

const updateCamera = () => {
  var tmp = JSON.parse(JSON.stringify(shownCameraInfo.value));
  tmp['type'] = 'Camera';
  store.updateComp(tmp);
  shownCameraInfo.value = null;
  showCameraInfo.value = false;
};  

const removeCamera = () => {
  var tmp = JSON.parse(JSON.stringify(shownCameraInfo.value));
  tmp['type'] = 'Camera';
  store.removeComp(tmp);
  shownCameraInfo.value = null;
  showCameraInfo.value = false;
};

onMounted(() => {
  updateShownCamera(props.selectedComp);
});

</script>

<template>
  <div class="camera-manager">
    <span class="flex w-full justify-between">
      <h2>Camera Manager</h2>
      <Button label="Add Camera" @click="showAddCamera" />
    </span>

    <ConfirmDialog></ConfirmDialog>
    <div v-if="showCameraInfo" class="camera">
      <h3>Camera {{ shownCameraInfo?.id ? shownCameraInfo.id : '(New)' }}</h3>
      <div class="form-grid">
        <div class="form-group">
          <label for="camera-id">ID: </label>
          <InputText v-model="shownCameraInfo.id" id="camera-id" />
        </div>
        <div class="form-group">
          <label for="camera-exposure_time">Exposure Time (μs): </label>
          <InputNumber v-model.number="shownCameraInfo.exposure_time" id="camera-exposure_time" mode="decimal" />
        </div>
        <div class="form-group">
          <label for="camera-pixel_size">Pixel Size (μm): </label>
          <InputNumber v-model.number="shownCameraInfo.pixel_size" id="camera-pixel_size" mode="decimal" :step="0.01" />
        </div>
        <div class="form-group">
          <label for="camera-focal_length">Focal Length (mm): </label>
          <InputNumber v-model.number="shownCameraInfo.focal_length" id="camera-focal_length" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label for="camera-pos">Position: </label>
          <InputText v-model="shownCameraInfo.pos" id="camera-pos" />
        </div>
      </div>
      
      <div class="button-container">
        <Button class="p-button-secondary p-2 mx-2" @click="cancel">Cancel</Button>
        <Button class="p-button-success p-2 mx-2" @click="addCamera" v-if="state == 'new'">Add</Button>
        <Button class="p-button-success p-2 mx-2" @click="state = 'update'" v-if="state == 'show'">Edit</Button>
        <Button class="p-button-success p-2 mx-2" @click="conf_update()" v-if="state == 'update'">Update</Button>
        <Button class="p-button-danger p-2 mx-2" @click="conf_remove()" v-if="state == 'update'">Remove</Button>
      </div>
    </div>
  </div>
</template>


<style scoped>
.camera-manager {
  margin: 20px;
}
.camera {
  margin: 10px 0;
  padding: 10px;
  border: 1px solid #ccc;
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