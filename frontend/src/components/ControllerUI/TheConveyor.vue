<script setup>

// TODO: Validate the array inputs or configure differently...
import { ref, watch, onMounted } from 'vue';
import Button from 'primevue/button';
import InputNumber from 'primevue/inputnumber';
import InputText from 'primevue/inputtext';
import ConfirmDialog from 'primevue/confirmdialog';
import { useConfirm } from "primevue/useconfirm";
import { controllerStore } from '@/stores/controller_store';

const confirm = useConfirm();
const store = controllerStore();
const showConveyorInfo = ref(false);
const shownConveyorInfo = ref(null);
const state = ref('show'); // 'show', 'new', 'update', used to determine which buttons to show

const _newConveyor = {
  id: -1,
  width: 300.0,
  length: 1030.0,
  cam_idx_vec: [0],
  // camIdxVecString: '0',
  pos: [-530.0, -160.0, 820.0, 0.0, 0.0, 0.5],
  // positionString: '-530.0, -160.0, 820.0, 0.0, 0.0, 0.5'
};

const props = defineProps({ selectedComp: Object });

// Confirm removal dialog
const conf_remove = () => {
    confirm.require({
        message: 'Remove this conveyor?',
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
        accept: () => { removeConveyor(); },
        reject: () => { }
    });
};

// Confirm update dialog
const conf_update = () => {
    confirm.require({
        message: 'Update the conveyor with new data?',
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
        accept: () => { updateConveyor(); },
        reject: () => { }
    });
};

const updateShownConveyor = (conveyorInfo) => {
  if (conveyorInfo?.type !== 'Conveyor') return;
  var tmp = JSON.parse(JSON.stringify(conveyorInfo));
  if(tmp?.label === 'Conveyors') {
    shownConveyorInfo.value = null;
    showConveyorInfo.value = false;
  } else {
    shownConveyorInfo.value = tmp;
    showConveyorInfo.value = true;
    state.value = 'show';
  }
};

watch(() => props.selectedComp, (newValue) => {
  updateShownConveyor(newValue);
});

const showAddConveyor = () => {
  shownConveyorInfo.value = JSON.parse(JSON.stringify(_newConveyor));
  showConveyorInfo.value = true;
  state.value = 'new';
};

const cancel = () => {
  shownConveyorInfo.value = null;
  showConveyorInfo.value = false;
};

const addConveyor = () => {
  var tmp = JSON.parse(JSON.stringify(shownConveyorInfo.value));
  tmp['type'] = 'Conveyor';
  store.addComp(tmp);
  shownConveyorInfo.value = null;
  showConveyorInfo.value = false;
};

const updateConveyor = () => {
  var tmp = JSON.parse(JSON.stringify(shownConveyorInfo.value));
  tmp['type'] = 'Conveyor';
  store.updateComp(tmp);
  shownConveyorInfo.value = null;
  showConveyorInfo.value = false;
};  

const removeConveyor = () => {
  var tmp = JSON.parse(JSON.stringify(shownConveyorInfo.value));
  tmp['type'] = 'Conveyor';
  store.removeComp(tmp);
  shownConveyorInfo.value = null;
  showConveyorInfo.value = false;
};

onMounted(() => {
  updateShownConveyor(props.selectedComp);
});

</script>

<template>
  <div class="conveyor-manager">
    <span class="flex w-full justify-between">
      <h2>Conveyor Manager</h2>
      <Button label="Add Conveyor" @click="showAddConveyor" />
    </span>

    <ConfirmDialog></ConfirmDialog>
    <div v-if="showConveyorInfo" class="conveyor">
      <h3>Conveyor {{ shownConveyorInfo?.id ? shownConveyorInfo.id : '(New)' }}</h3>
      <div class="form-grid">
        <div class="form-group">
          <label for="conveyor-width">Width (mm): </label>
          <InputNumber v-model.number="shownConveyorInfo.width" id="conveyor-width" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label for="conveyor-length">Length (mm): </label>
          <InputNumber v-model.number="shownConveyorInfo.length" id="conveyor-length" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label for="conveyor-cam_idx_vec">Camera Indices: </label>
          <InputText v-model="shownConveyorInfo.cam_idx_vec" id="conveyor-cam_idx_vec" />
        </div>
        <div class="form-group">
          <label for="conveyor-pos">Position: </label>
          <InputText v-model="shownConveyorInfo.pos" id="conveyor-pos" />
        </div>
      </div>
      
      <div class="button-container">
        <Button class="p-button-secondary p-2 mx-2" @click="cancel">Cancel</Button>
        <Button class="p-button-success p-2 mx-2" @click="addConveyor" v-if="state == 'new'">Add</Button>
        <Button class="p-button-success p-2 mx-2" @click="state = 'update'" v-if="state == 'show'">Edit</Button>
        <Button class="p-button-success p-2 mx-2" @click="conf_update()" v-if="state == 'update'">Update</Button>
        <Button class="p-button-danger p-2 mx-2" @click="conf_remove()" v-if="state == 'update'">Remove</Button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.conveyor-manager {
  margin: 20px;
}
.conveyor {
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