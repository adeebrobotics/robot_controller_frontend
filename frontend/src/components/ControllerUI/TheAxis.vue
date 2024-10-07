<script setup>
import { ref } from 'vue';
import Button from 'primevue/button';
import AxisInfo from './AxisInfo.vue';
import { controllerStore } from '@/stores/controller_store';

const store = controllerStore();

const props = defineProps({
  displayedAxisKey: String
});


const showAxisInfo = ref(false);  
const shownAxis = ref(null);

const addAxis = () => {
  showAxisInfo.value = true;
  shownAxis.value = null;
  // var _axes = store.getAxes();
  // const newAxisId = _axes.children.length;
  // shownAxis.value = _newAxis
  // shownAxis.value.id = newAxisId
  // console.log(shownAxis.value)
};

const cancelInfo = () => {
  showAxisInfo.value = false;
  shownAxis.value = null;
}

const addInfo = (info) => {
  console.log(info);
  store.addAxis(info);
  showAxisInfo.value = false;
}

const updateInfo = (info) => {
  console.log(info);
}
</script>

<template>
  <div class="axis-manager">
    <span class="flex w-full justify-between">
    <h3>Axis Manager</h3>
    <Button label="Add Axis" @click="addAxis" />
    </span>

    <AxisInfo v-if="showAxisInfo" :axis="shownAxis" :show="showAxisInfo" @cancel="cancelInfo" @add="addInfo" @update="updateInfo" />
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
