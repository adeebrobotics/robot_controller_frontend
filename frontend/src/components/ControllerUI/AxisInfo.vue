<script setup>  
import { onMounted, ref, watch } from 'vue';
import InputNumber from 'primevue/inputnumber';
import Select from 'primevue/select';
import Button from 'primevue/button';
import ConfirmDialog from 'primevue/confirmdialog';
import { useConfirm } from "primevue/useconfirm";


const directionOptions = [
  { label: 'Straight', value: 'straight' },
  { label: 'Reverse', value: 'reverse' }
];

var _newAxis = {
  id: -1,
  enco_offst: 0,
  gear_ratio: 1,
  direction: 'straight',
  network_idx: 0
};

// Confirm removal dialog
const conf_remove = () => {
    confirm.require({
        message: 'Remove this axis?',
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
        accept: () => { remove(); },
        reject: () => { }
    });
};
// Confirm update dialog
const conf_update = () => {
    confirm.require({
        message: 'Update the axis with new data?',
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
        accept: () => { update(); },
        reject: () => { }
    });
};

const state = ref('new');
const props = defineProps({
  axis: Object,
});
const axisInfo = ref(_newAxis);

const confirm = useConfirm();

const updateAxisInfo = (newVal) => {
  console.log(newVal);
  if (newVal == null) {
    axisInfo.value = _newAxis;
    state.value = 'new';
  } else {
    axisInfo.value = newVal;
    state.value = 'show';
  }
}

const emit = defineEmits(['cancel', 'add', 'update', 'remove']);

const cancel = () => {
  emit('cancel');
  axisInfo.value = _newAxis;
}

const remove = () => {
  emit('remove', axisInfo.value);
  axisInfo.value = _newAxis;
  state.value = 'new';
}

const update = () => {
   // TODO: Validate
  emit('update', axisInfo.value);
  axisInfo.value = _newAxis;
  state.value = 'new';
}

const add = () => {
    // TODO: Validate
    emit('add', axisInfo.value);
    state.value = 'show';
    axisInfo.value = _newAxis;
}

watch(() => props.axis, (newVal) => {
  updateAxisInfo(newVal);
});
onMounted(() => {
  updateAxisInfo(props.axis);
});

</script>

<template>
  <ConfirmDialog></ConfirmDialog>
  <div class="axis-item">
    <h4>Axis {{ axisInfo.id < 0 ? '(next id)' : axisInfo.id }}</h4>
    <div class="form-grid">
        <div class="form-group">
          <label>Encoder Offset:</label>
          <InputNumber v-model="axisInfo.enco_offst" mode="decimal" :step="1" />
        </div>
        <div class="form-group">
          <label>Gear Ratio:</label>
          <InputNumber v-model="axisInfo.gear_ratio" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
        <label>Direction:</label>
        <Select v-model="axisInfo.direction" :options="directionOptions" optionLabel="label" optionValue="value" />
      </div>
      <div class="form-group">
        <label>Network Index:</label>
        <InputNumber v-model="axisInfo.network_idx" mode="decimal" :step="1" />
      </div>
      <div class="button-container">
        <Button class="p-button-secondary p-2 mx-2" @click="cancel">Cancel</Button>
        <Button class="p-button-success p-2 mx-2" @click="add" v-if="state == 'new'">Add</Button>
        <Button class="p-button-success p-2 mx-2" @click="state = 'update'" v-if="state == 'show'">Edit</Button>
        <Button class="p-button-success p-2 mx-2" @click="conf_update()" v-if="state == 'update'">Update</Button>
        <Button class="p-button-danger p-2 mx-2" @click="conf_remove()" v-if="state == 'update'">Remove</Button>
      </div>
    </div>
  </div>

</template>

<style scoped>
.axis-item {
  border: 1px solid #ccc;
  padding: 10px;
  margin-top: 10px;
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