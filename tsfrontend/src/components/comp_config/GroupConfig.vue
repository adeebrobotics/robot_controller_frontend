<script setup lang="ts">
import { type Ref, ref, watch, computed, onMounted } from 'vue';
import InputText from 'primevue/inputtext';
import SelectButton from 'primevue/selectbutton';
import { sample_components } from '@/stores/controller';
import { useControllerStore } from '@/stores/useControllerStore';
import type { Group, GroupType, CylindricalZ, DeltaType, GantryType, WorldLimitsType } from '@/stores/controller';
// import GroupTypeConfig from '@/components/comp_config/GroupTypeConfig.vue';
import DeltaTypeConfig from '@/components/comp_config/DeltaTypeConfig.vue';
import GantryTypeConfig from '@/components/comp_config/GantryTypeConfig.vue';
import CylindricalZTypeConfig from '@/components/comp_config/CylindricalZTypeConfig.vue';
import CompActionButtons from '@/components/comp_config/CompActionButtons.vue'; 

import type { SelectButtonChangeEvent } from 'primevue/selectbutton';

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

const groupTypeOptions = [ 'Delta', 'Gantry' ];
const worldLimitsTypeOptions = [ 'CylindricalZ' ];

const controller = useControllerStore();
const cfg = ref<Group>(props.newConfig ? { ...sample_components.group } : { ...props.config });
const gtypeName = ref<string>(Object.keys(cfg.value.group_type)[0]);
// const wlTypeName = ref<string | null>(cfg.value.world_limits_type?.CylindricalZ[0] ?? null);
const wltypeName = ref<string | null>(cfg.value.world_limits_type?.CylindricalZ ? 'CylindricalZ' : null);
const wltype = ref<CylindricalZ | null>(cfg.value.world_limits_type?.CylindricalZ ?? sample_components.group.world_limits_type?.CylindricalZ);

var savedCfg: Group = JSON.parse(JSON.stringify(cfg.value));

const cfgGTDelta: Ref<DeltaType> = ref<DeltaType>(props.config.group_type.Delta ?? sample_components.group.group_type.Delta);
const cfgGTGantry: Ref<GantryType> = ref<GantryType>(props.config.group_type.Gantry ?? sample_components.group.group_type.Gantry);

const create = async () => {
  const created: boolean = await controller.createGroup(cfg.value);
  if (created) { emit('created'); }
};

const update = async () => {
  const updateSuccess = await controller.updateGroup(props.compIdx, cfg.value); // Updated to include compIdx
//   if (updateSuccess) { savedCfg = cfg.value; }
  emit('updated');
};

const cancel = () => {
  if (savedCfg != null) { 
    console.log('cancel', savedCfg);
    cfg.value = savedCfg; 
    if (savedCfg.group_type.Delta) {
        gtypeName.value = 'Delta';
        cfgGTDelta.value = savedCfg.group_type.Delta;
    }
    else if (savedCfg.group_type.Gantry) {
        gtypeName.value = 'Gantry';
        cfgGTGantry.value = savedCfg.group_type.Gantry;
    }
  }
  emit('cancel');
}

const updateGroupType = (e: SelectButtonChangeEvent) => {
  if (! groupTypeOptions.includes(e.value)) { return; }
    if (e.value == 'Delta') { cfg.value.group_type = {'Delta' : cfgGTDelta.value } as GroupType; }
    else { cfg.value.group_type = {'Gantry' : cfgGTGantry.value } as GroupType; }
}

const updateWorldLimitsType = (e: SelectButtonChangeEvent) => {
  if (! worldLimitsTypeOptions.includes(e.value)) { return; }
    if (e.value == 'CylindricalZ') { cfg.value.world_limits_type = {'CylindricalZ' : wltype.value } as WorldLimitsType; }
}

watch(() => props.config, (newVal) => {
  if (!props.newConfig) {
    cfg.value = newVal;
    if (newVal.group_type.Delta) {
        gtypeName.value = 'Delta';
        cfgGTDelta.value = newVal.group_type.Delta;
    }
    else if (newVal.group_type.Gantry) {
        gtypeName.value = 'Gantry';
        cfgGTGantry.value = newVal.group_type.Gantry;
    }

    // update the worldLimits
    if (newVal.world_limits_type && newVal.world_limits_type?.CylindricalZ) {
        wltypeName.value = 'CylindricalZ';
        wltype.value = newVal.world_limits_type.CylindricalZ;
    } else { wltypeName.value = null; }
  }
});
watch(() => props.editEnabled, (newVal) => {
    if (newVal) { savedCfg = JSON.parse(JSON.stringify(cfg.value)); }
});
onMounted(() => {
    if (!props.newConfig) {
      cfg.value = props.config;
      // update the worldLimits
      if (cfg.value.world_limits_type && cfg.value.world_limits_type?.CylindricalZ) {
          wltypeName.value = 'CylindricalZ';
        wltype.value = cfg.value.world_limits_type.CylindricalZ;
      } else { wltypeName.value = null; }
      if (cfg.value.group_type.Delta) {
        gtypeName.value = 'Delta';
        cfgGTDelta.value = cfg.value.group_type.Delta;
      }
      else if (cfg.value.group_type.Gantry) {
        gtypeName.value = 'Gantry';
        cfgGTGantry.value = cfg.value.group_type.Gantry
      }
    } else {
      cfg.value = sample_components.group;
      gtypeName.value = 'Delta';
      cfgGTDelta.value = sample_components.group.group_type.Delta;
    }
});

</script>

<template>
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
          <SelectButton v-model="gtypeName" :options="groupTypeOptions" id="group-group_type" 
            :allowEmpty="false" :disabled="!editEnabled" @change="updateGroupType"/>
        </div>
        <div class="form-group">
          <DeltaTypeConfig v-if="gtypeName == 'Delta'" :deltaConfig="cfgGTDelta" :editEnabled="editEnabled" />
          <GantryTypeConfig v-else-if="gtypeName == 'Gantry'" :gantryConfig="cfgGTGantry" :editEnabled="editEnabled" />
        </div>
      </div>
      <div class="form-group">
        <label for="group-world_limits_type">World Limits Type: </label>
        <SelectButton v-model="wltypeName" :options="worldLimitsTypeOptions" id="group-world_limits_type" 
          :disabled="!editEnabled" @change="updateWorldLimitsType"/> 
      </div>
      <template v-if="wltypeName === 'CylindricalZ'">
        <CylindricalZTypeConfig :cylindricalZType="wltype" :editEnabled="editEnabled" />
      </template>
    </div>
    <CompActionButtons :editEnabled="editEnabled" :newConfig="props.newConfig" 
      @update="update" @cancel="cancel" @create="create" />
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

</style>