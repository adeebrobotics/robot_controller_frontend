<script setup>
import { ref, watch, onMounted } from 'vue';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import SelectButton from 'primevue/selectbutton';
import ConfirmDialog from 'primevue/confirmdialog';
import { useConfirm } from "primevue/useconfirm";
import { controllerStore } from '@/stores/controller_store';

const confirm = useConfirm();
const store = controllerStore();
const showGroupInfo = ref(false);
const shownGroupInfo = ref(null);
const state = ref('show'); // 'show', 'new', 'update', used to determine which buttons to show

const groupTypeOptions = [
  { label: 'Delta', value: 'Delta' },
  { label: 'Gantry', value: 'Gantry' }
];

const worldLimitsTypeOptions = [
  { label: 'CylindricalZ', value: 'CylindricalZ' }
  // Add other limit types if needed
];

const _newGroup = {
  id: '',
  axs_idx_vec: [0, 1, 2, 3],
  joint_pos_min_vec: [-45, -45, -45, -91],
  joint_pos_max_vec: [90, 90, 90, 91],
  pos: [0, 0, 0, 0, 0, 0],
  group_type: 'Delta',
  world_limits_type: 'CylindricalZ',
  z_min: 665.0,
  z_max: 820.0,
  r_xy_max: 400.0,
  base_radius: 255.0,
  base_offset: 60.0
};

const props = defineProps({ selectedComp: Object });

// Confirm removal dialog
const conf_remove = () => {
    confirm.require({
        message: 'Remove this group?',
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
        accept: () => { removeGroup(); },
        reject: () => { }
    });
};

// Confirm update dialog
const conf_update = () => {
    confirm.require({
        message: 'Update the group with new data?',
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
        accept: () => { updateGroup(); },
        reject: () => { }
    });
};

const updateShownGroup = (groupInfo) => {
  if (groupInfo?.type !== 'Group') return;
  var tmp = JSON.parse(JSON.stringify(groupInfo));
  if(tmp?.label === 'Groups') {
    shownGroupInfo.value = null;
    showGroupInfo.value = false;
  } else {
    shownGroupInfo.value = tmp;
    showGroupInfo.value = true;
    state.value = 'show';
  }
};

watch(() => props.selectedComp, (newValue) => {
  updateShownGroup(newValue);
  console.log(newValue);
});

const showAddGroup = () => {
  shownGroupInfo.value = JSON.parse(JSON.stringify(_newGroup));
  showGroupInfo.value = true;
  state.value = 'new';
};

const cancel = () => {
  shownGroupInfo.value = null;
  showGroupInfo.value = false;
};

const addGroup = () => {
  // Deep copy the group info to avoid reference issues
  var tmp = JSON.parse(JSON.stringify(shownGroupInfo.value));
  tmp['type'] = 'Group';
  store.addComp(tmp);
  shownGroupInfo.value = null;
  showGroupInfo.value = false;
};

const updateGroup = () => {
  // Deep copy the group info to avoid reference issues
  var tmp = JSON.parse(JSON.stringify(shownGroupInfo.value));
  tmp['type'] = 'Group';
  store.updateComp(tmp);
  shownGroupInfo.value = null;
  showGroupInfo.value = false;
};  

const removeGroup = () => {
  var tmp = JSON.parse(JSON.stringify(shownGroupInfo.value));
  tmp['type'] = 'Group';
  store.removeComp(tmp);
  shownGroupInfo.value = null;
  showGroupInfo.value = false;
};

onMounted(() => {
  updateShownGroup(props.selectedComp);
});

</script>

<template>
  <div class="group-manager">
    <span class="flex w-full justify-between">
      <h2>Group Manager</h2>
      <Button label="Add Group" @click="showAddGroup" />
    </span>

    <ConfirmDialog></ConfirmDialog>
    <div v-if="showGroupInfo" class="group">
      <h3>Group {{ shownGroupInfo?.id ? shownGroupInfo.id : '(New)' }}</h3>
      <div class="form-grid">
        <div class="form-group">
          <label for="group-axs_idx_vec">Axes Indices: </label>
          <InputText v-model="shownGroupInfo.axs_idx_vec" id="group-axs_idx_vec" />
        </div>
        <div class="form-group">
          <label for="group-joint_pos_min_vec">Joint Position Min: </label>
          <InputText v-model="shownGroupInfo.joint_pos_min_vec" id="group-joint_pos_min_vec" />
        </div>
        <div class="form-group">
          <label for="group-joint_pos_max_vec">Joint Position Max: </label>
          <InputText v-model="shownGroupInfo.joint_pos_max_vec" id="group-joint_pos_max_vec"/>
        </div>
        <div class="form-group">
          <label for="group-pos">Position: </label>
          <InputText v-model="shownGroupInfo.pos" id="group-pos" />
        </div>
        <div class="form-group">
          <label for="group-group_type">Group Type: </label>
          <SelectButton v-model="shownGroupInfo.group_type" :options="groupTypeOptions" id="group-group_type" 
            optionLabel="label" optionValue="value"/>
        </div>
        
        <!-- Delta-specific fields -->
        <template v-if="shownGroupInfo.group_type === 'Delta'">
          <div class="form-group">
            <label for="group-base_radius">Base Radius (mm): </label>
            <InputNumber v-model.number="shownGroupInfo.base_radius" id="group-base_radius" mode="decimal" :step="0.1" />
          </div>
          <div class="form-group">
            <label for="group-base_offset">Base Offset (mm): </label>
            <InputNumber v-model.number="shownGroupInfo.base_offset" id="group-base_offset" mode="decimal" :step="0.1" />
          </div>
        </template>
        
        <!-- World Limits Type -->
        <div class="form-group">
          <label for="group-world_limits_type">World Limits Type: </label>
          <SelectButton v-model="shownGroupInfo.world_limits_type" :options="worldLimitsTypeOptions" id="group-world_limits_type" 
            optionLabel="label" optionValue="value" />
        </div>
        
        <!-- CylindricalZ-specific fields -->
        <template v-if="shownGroupInfo.world_limits_type === 'CylindricalZ'">
          <div class="form-group">
            <label for="group-z_min">Z Min (mm): </label>
            <InputNumber v-model.number="shownGroupInfo.z_min" id="group-z_min" mode="decimal" :step="0.1" />
          </div>
          <div class="form-group">
            <label for="group-z_max">Z Max (mm): </label>
            <InputNumber v-model.number="shownGroupInfo.z_max" id="group-z_max" mode="decimal" :step="0.1" />
          </div>
          <div class="form-group">
            <label for="group-r_xy_max">R XY Max (mm): </label>
            <InputNumber v-model.number="shownGroupInfo.r_xy_max" id="group-r_xy_max" mode="decimal" :step="0.1" />
          </div>
        </template>
      </div>
      
      <div class="button-container">
        <Button class="p-button-secondary p-2 mx-2" @click="cancel">Cancel</Button>
        <Button class="p-button-success p-2 mx-2" @click="addGroup" v-if="state == 'new'">Add</Button>
        <Button class="p-button-success p-2 mx-2" @click="state = 'update'" v-if="state == 'show'">Edit</Button>
        <Button class="p-button-success p-2 mx-2" @click="conf_update()" v-if="state == 'update'">Update</Button>
        <Button class="p-button-danger p-2 mx-2" @click="conf_remove()" v-if="state == 'update'">Remove</Button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.group-manager {
  margin: 20px;
}
.group {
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