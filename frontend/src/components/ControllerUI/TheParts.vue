<script setup>
import { ref, watch, onMounted } from 'vue';
import Button from 'primevue/button';
import InputNumber from 'primevue/inputnumber';
import SelectButton from 'primevue/selectbutton';
import ConfirmDialog from 'primevue/confirmdialog';
import { useConfirm } from "primevue/useconfirm";
import { controllerStore } from '@/stores/controller_store';


const confirm = useConfirm();
const store = controllerStore();
const showPartInfo = ref(false);
const shownPartInfo = ref(null);
const state = ref('show'); // 'show', 'new', 'update', used to determine which buttons to show

const labelOptions = [
  { label: 'None', value: ''},
  { label: 'Alphabetic', value: 'alphabetic' },
  { label: 'Alphanumeric', value: 'alphanumeric' },
  { label: 'Text', value: 'text' }
];

const _newPart = {
  id: -1,
  width: 54.0,
  length: 70.0,
  height: 0.0,
  mass: 0.100,
  inertia_zz: 1.0,
  label: 'alphabetic',
  max_linear_error: 15.0
};

const props = defineProps({ selectedComp: Object });

// Confirm removal dialog
const conf_remove = () => {
    confirm.require({
        message: 'Remove this part?',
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
        accept: () => { removePart(); },
        reject: () => { }
    });
};
// Confirm update dialog
const conf_update = () => {
    confirm.require({
        message: 'Update the part with new data?',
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
        accept: () => { updatePart(); },
        reject: () => { }
    });
};

const updateShownPart = (partInfo) => {
  if (partInfo?.type !== 'Part') return;
  // else
  var tmp = JSON.parse(JSON.stringify(partInfo));
  if(tmp?.label === 'Parts') {
    shownPartInfo.value = null;
    showPartInfo.value = false;
  } else {
    shownPartInfo.value = tmp;
    showPartInfo.value = true;
    state.value = 'show';
  }
};

watch(() => props.selectedComp, (newValue) => {
  updateShownPart(newValue);
  console.log(newValue);
});

const showAddPart = () => {
  shownPartInfo.value = JSON.parse(JSON.stringify(_newPart));
  showPartInfo.value = true;
  state.value = 'new';
};

const cancel = () => {
  shownPartInfo.value = null;
  showPartInfo.value = false;
};

const addPart = () => {
  var tmp = JSON.parse(JSON.stringify(shownPartInfo.value));
  tmp['type'] = 'Part';
  store.addComp(tmp);
  shownPartInfo.value = null;
  showPartInfo.value = false;
};

const updatePart = () => {
  var tmp = JSON.parse(JSON.stringify(shownPartInfo.value));
  tmp['type'] = 'Part';
  store.updateComp(tmp);
  shownPartInfo.value = null;
  showPartInfo.value = false;
};  

const removePart = () => {
  var tmp = JSON.parse(JSON.stringify(shownPartInfo.value));
  tmp['type'] = 'Part';
  store.removeComp(tmp);
  shownPartInfo.value = null;
  showPartInfo.value = false;
};

onMounted(() => {
  updateShownPart(props.selectedComp);
});

</script>

<template>
  <div class="part-manager">
    <span class="flex w-full justify-between">
      <h2>Part Manager</h2>
      <Button label="Add Part" @click="showAddPart" />
    </span>

  <ConfirmDialog></ConfirmDialog>
    <div v-if="showPartInfo" class="part">
      <h3>Part {{ shownPartInfo?.id ? shownPartInfo.id : '(New)' }}</h3>
      <div class="form-grid">
        <div class="form-group">
          <label for="part-width">Width (mm): </label>
          <InputNumber v-model.number="shownPartInfo.width" id="part-width" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label for="part-length">Length (mm): </label>
          <InputNumber v-model.number="shownPartInfo.length" id="part-length" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label for="part-height">Height (mm): </label>
          <InputNumber v-model.number="shownPartInfo.height" id="part-height" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label for="part-mass">Mass (Kg): </label>
          <InputNumber v-model.number="shownPartInfo.mass" id="part-mass" mode="decimal" :step="0.001" />
        </div>
        <div class="form-group">
          <label for="part-inertia_zz">Inertia Zz (Kg.mm<sup>2</sup>): </label>
          <InputNumber v-model.number="shownPartInfo.inertia_zz" id="part-inertia_zz" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label for="part-label">Label: </label>
          <SelectButton v-model="shownPartInfo.label" :options="labelOptions" id="part-label" 
            optionLabel="label" optionValue="value" />
        </div>
        <div class="form-group">
          <label for="part-max_linear_error">Max Linear Error (%): </label>
          <InputNumber v-model.number="shownPartInfo.max_linear_error" id="part-max_linear_error" mode="decimal" :step="0.1" />
        </div>
      </div>
      
      <div class="button-container">
        <Button class="p-button-secondary p-2 mx-2" @click="cancel">Cancel</Button>
        <Button class="p-button-success p-2 mx-2" @click="addPart" v-if="state == 'new'">Add</Button>
        <Button class="p-button-success p-2 mx-2" @click="state = 'update'" v-if="state == 'show'">Edit</Button>
        <Button class="p-button-success p-2 mx-2" @click="conf_update()" v-if="state == 'update'">Update</Button>
        <Button class="p-button-danger p-2 mx-2" @click="conf_remove()" v-if="state == 'update'">Remove</Button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.part-manager {
  margin: 20px;
}
.part {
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