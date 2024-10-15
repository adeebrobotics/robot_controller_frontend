<script setup lang="ts">
import { ref, watch } from 'vue';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import SelectButton from 'primevue/selectbutton';
import { sample_components } from '@/stores/controller';
import { useControllerStore } from '@/stores/useControllerStore';
import type { Group, GroupType, WorldLimitsType, DeltaType, GantryType } from '@/stores/controller';
import GroupTypeConfig from '@/components/comp_config/GroupTypeConfig.vue';
import CompActionButtons from '@/components/comp_config/CompActionButtons.vue'; 

const emit = defineEmits<{
  (e: 'updated'): void;
  (e: 'cancel'): void;
  (e: 'created'): void;
}>();

const props = defineProps<{ 
    config: Group, 
    editEnabled: boolean,
    newConfig: boolean,
    compIdx: number, // Added compIdx for index
}>();

const grpType = ref<GroupType>(props.config.group_type ?? sample_components.group.group_type);
const worldLimitsType = ref<WorldLimitsType>(props.config.world_limits_type ?? sample_components.group.world_limits_type);

const groupTypeOptions = [ 'Delta', 'Gantry' ];
//   { label: 'Delta', value:   },
//   { label: 'Gantry', value: grpType.value }
// ];
var savedGroupTypeValues = { 'Delta': null, 'Gantry': null };

const worldLimitsTypeOptions = [
  { label: 'CylindricalZ', value: worldLimitsType.value }
];

const controller = useControllerStore();
const cfg = ref<Group>(props.newConfig ? { ...sample_components.group } : { ...props.config });
var savedCfg: Group = JSON.parse(JSON.stringify(cfg.value));

watch(() => props.config, (newVal) => {
  if (!props.newConfig) {
    cfg.value = newVal;
  }
});

const create = () => {
  const created: Group = controller.createGroup(cfg.value);
  emit('created');
};

const update = () => {
  const updateSuccess = controller.updateGroup(props.compIdx, cfg.value); // Updated to include compIdx
  if (updateSuccess) { savedCfg = cfg.value; }
  emit('updated');
};

const updateGroupType = (e: any) => {
  const newGrpType = e.value;
  const oldGrpType = cfg.value.group_type?.type ?? '';
  // TODO: do we need to keep the null?
  console.log('updateGroupType', e.value);
  cfg.value.group_type = e.value;

  if (oldGrpType in ['Delta', 'Gantry']) {
    // TODO: this should be fine, but check if we can get rid of the error...
    savedGroupTypeValues[oldGrpType] = cfg.value.group_type;
  }
}

</script>

<template>{{cfg.group_type?.type === 'Delta'}} -- {{ cfg }}
  <div class="group border m-2 p-4">
    <div class="form-grid">
      <div class="form-group">
        <label for="group-axs_idx_vec">Axes Indices: </label>
        <InputText v-model="cfg.axs_idx_vec" id="group-axs_idx_vec" :disabled="!editEnabled" /> 
      </div>
      <div class="form-group">
        <label for="group-joint_pos_min_vec">Joint Position Min: </label>
        <InputText v-model="cfg.joint_pos_min_vec" id="group-joint_pos_min_vec" :disabled="!editEnabled" /> 
      </div>
      <div class="form-group">
        <label for="group-joint_pos_max_vec">Joint Position Max: </label>
        <InputText v-model="cfg.joint_pos_max_vec" id="group-joint_pos_max_vec" :disabled="!editEnabled" /> 
      </div>
      <div class="form-group">
        <label for="group-pos">Position: </label>
        <InputText v-model="cfg.pos" id="group-pos" :disabled="!editEnabled" /> 
    </div>
      <div class="grid grid-cols-subgrid gap-2 col-span-2">
      <div class="form-group ">
        <label for="group-group_type">Group Type: </label>
        <SelectButton v-model="cfg.group_type" :options="groupTypeOptions" id="group-group_type" 
        :allowEmpty="false" :disabled="!editEnabled" @change="updateGroupType"/>
      </div>
      <GroupTypeConfig
        :groupType="cfg.group_type" 
        :editEnabled="editEnabled" 
        :onUpdate="updateGroupType" 
        />
      </div>
      <div class="form-group">
        <label for="group-world_limits_type">World Limits Type: </label>
        <SelectButton v-model="worldLimitsType" :options="worldLimitsTypeOptions" id="group-world_limits_type" 
          optionLabel="label" optionValue="value" :disabled="!editEnabled" /> 
      </div>
      <template v-if="cfg.world_limits_type?.type === 'CylindricalZ'">
        <div class="form-group">
          <label for="group-z_min">Z Min (mm): </label>
          <InputNumber v-model.number="cfg.world_limits_type.z_min" id="group-z_min" mode="decimal" :step="0.1" :disabled="!editEnabled" />
        </div>
        <div class="form-group">
          <label for="group-z_max">Z Max (mm): </label>
          <InputNumber v-model.number="cfg.world_limits_type.z_max" id="group-z_max" mode="decimal" :step="0.1" :disabled="!editEnabled" />
        </div>
        <div class="form-group">
          <label for="group-r_xy_max">R XY Max (mm): </label>
          <InputNumber v-model.number="cfg.world_limits_type.r_xy_max" id="group-r_xy_max" mode="decimal" :step="0.1" :disabled="!editEnabled" />
        </div>
      </template>
    </div>
    <CompActionButtons :editEnabled="editEnabled" :newConfig="props.newConfig" 
      @update="update" @cancel="$emit('cancel')" @create="create" />
  </div>
</template>

<style scoped>
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr; /* Two columns */
  gap: 10px; /* Space between grid items */
}
.form-group {
  display: flex;
  flex-direction: column; /* Stack label and input vertically */
}

.form-group-col-2 {
  display: flex;
  flex-direction: column; /* Stack label and input vertically */
  grid-column: span 2;
}
</style>