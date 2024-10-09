<script setup>
import { onMounted, ref, watch } from 'vue';
import Button from 'primevue/button';
import AxisInfo from './AxisInfo.vue';
import { controllerStore } from '@/stores/controller_store';

const store = controllerStore();
const showAxis = ref(false);
const shownAxisInfo = ref(null);  

const props = defineProps({ selectedComp: Object });

const updateShownAxis = (axisInfo) => {
  if (axisInfo?.type !== 'Axis') return;
  // else
  
  // Copy data to a temp var. Might need deeper copy for stuff other than axis
  // TODO: Check if we need to do a deep copy using json stringify
  // var tmp = { ...newValue };
  var tmp = JSON.parse(JSON.stringify(axisInfo));
  if(tmp?.label === 'Axes') {
    shownAxisInfo.value = null
    showAxis.value = false;
  } else {
    console.log(tmp);
    shownAxisInfo.value = tmp
    showAxis.value = true;
  }
};

// Watch for changes in selectedComp
watch(() => props.selectedComp, (newValue) => {
  console.log(newValue);
  updateShownAxis(newValue); // Update shownAxis when selectedComp changes
});

onMounted(() => {
  updateShownAxis(props.selectedComp);
});

const addAxis = () => {
  showAxis.value = true;
  shownAxisInfo.value = null;
};

const cancelInfo = () => {
  showAxis.value = false;
  shownAxisInfo.value = null;
}

const addInfo = (info) => {
  var tmp = JSON.parse(JSON.stringify(info));
  tmp['type'] = 'Axis';
  store.addComp(tmp);
  shownAxisInfo.value = null;
  showAxis.value = false;
}

const updateInfo = (info) => {
  var tmp = JSON.parse(JSON.stringify(info));
  tmp['type'] = 'Axis'; 
  var update = store.updateComp(tmp);
  // TODO: Check if update is successful
  shownAxisInfo.value = null;
  showAxis.value = false;
}

const removeInfo = (info) => {
  var remove = store.removeComp(info);
  // TODO check is the removal is successful
  console.log('Removed: ' + info);
}

</script>

<template>
  <div class="axis-manager">
    <span class="flex w-full justify-between">
    <h2>Axis Manager: {{ selectedComp.label }}</h2>
    <Button label="Add Axis" @click="addAxis" />
    </span>

    <AxisInfo v-if="showAxis" :axis="shownAxisInfo" @cancel="cancelInfo" 
    @add="addInfo" @update="updateInfo" @remove="removeInfo" />
  </div>
</template>

<style scoped>
.axis-manager {
  margin: 20px;
}
.axis-item {
  border: 1px solid #ccc;
  padding: 10px;
  margin-top: 10px;
}
</style>
