<script setup>  
import { onMounted, ref } from 'vue';
import InputNumber from 'primevue/inputnumber';
import Select from 'primevue/select';
import Button from 'primevue/button';

const directionOptions = [
  { label: 'Straight', value: 'straight' },
  { label: 'Reverse', value: 'reverse' }
];

var _newAxis = {
  id: -1,
  encoderResolution: 0,
  gearRatio: 1,
  direction: 'straight',
  networkIndex: 0
};

const axisInfo = ref(_newAxis);
const isNew = ref(false);

const props = defineProps({
  axis: Object,
  show: Boolean,
});
const emit = defineEmits(['cancel', 'add', 'update']);

const cancel = () => {
    axisInfo.value = _newAxis;
    emit('cancel');
}

const remove = () => {
    emit('remove', axisInfo.value);
    axisInfo.value = _newAxis;
}

const update = () => {
    // TODO: Validate
    console.log(axisInfo.value);
    emit('update', axisInfo.value);
    // Reset values
    axisInfo.value = _newAxis;
    
}

const add = () => {
    // TODO: Validate
    console.log(axisInfo.value);
    emit('add', axisInfo.value);
    axisInfo.value = _newAxis;
}

onMounted(() => {
  if (props.axis == null) {
    isNew.value = true;
    axisInfo.value = _newAxis;
  }
  else {
    isNew.value = false;
    axisInfo.value = props.axis;
    }
  console.log(axisInfo.value);
});

</script>

<template>
    <div class="axis-item" v-if="show">
      <h4>Axis {{ axisInfo.id < 0 ? '(new)' : axisInfo.id }}</h4>
      <div>
        <label>Encoder Resolution:</label>
        <InputNumber v-model="axisInfo.encoderResolution" mode="decimal" :step="1" />
      </div>
      <div>
        <label>Gear Ratio:</label>
        <InputNumber v-model="axisInfo.gearRatio" mode="decimal" :step="0.1" />
      </div>
      <div>
        <label>Direction:</label>
        <Select v-model="axisInfo.direction" :options="directionOptions" optionLabel="label" optionValue="value" />
      </div>
      <div>
        <label>Network Index:</label>
        <InputNumber v-model="axisInfo.networkIndex" mode="decimal" :step="1" />
      </div>
      <div class="button-container">
      <Button class="p-button-secondary p-2 mx-2" @click="cancel">Cancel</Button>
      <Button class="p-button-success p-2 mx-2" @click="add" v-if="isNew">Add</Button>
      <Button class="p-button-success p-2 mx-2" @click="update" v-else>Update</Button>
      <Button class="p-button-danger p-2 mx-2" @click="remove" v-else>Remove</Button>
    </div>
    </div>
</template>