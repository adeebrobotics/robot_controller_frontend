<template>
  <div class="group-manager">
    <span class="flex w-full justify-between">
    <h2>Group Manager</h2>
    <Button label="Add Group" @click="addGroup" />
    </span>
    <div v-for="(group, index) in groups" :key="index" class="group">
      <h3>Group {{ index + 1 }}</h3>

      <div class="form-grid">
        <div class="form-group">  
          <label :for="'axs_idx_vec-' + index">Axes Indices: </label>
          <InputText v-model="group.axs_idx_vec" :id="'axs_idx_vec-' + index" @input="updateArrayField(index, 'axs_idx_vec')" />
        </div>
      <div class="form-group">
          <label :for="'joint_pos_min_vec-' + index">Joint Position Min: </label>
          <InputText v-model="group.joint_pos_min_vec" :id="'joint_pos_min_vec-' + index" @input="updateArrayField(index, 'joint_pos_min_vec')" />
        </div>
        <div class="form-group">
          <label :for="'joint_pos_max_vec-' + index">Joint Position Max: </label>
          <InputText v-model="group.joint_pos_max_vec" :id="'joint_pos_max_vec-' + index" @input="updateArrayField(index, 'joint_pos_max_vec')" />
        </div>
        <div class="form-group">
          <label :for="'pos-' + index">Position: </label>
          <InputText v-model="group.pos" :id="'pos-' + index" @input="updateArrayField(index, 'pos')" />
        </div>
        <div class="form-group">
        <label :for="'group_type-' + index">Group Type: </label>
          <SelectButton v-model="group.group_type" :options="groupTypeOptions" :id="'group_type-' + index"
            optionLabel="label" optionValue="value" @change="updateGroupType(index)" />
        </div>
      
      <!-- Delta-specific fields -->
      <template v-if="group.group_type === 'Delta'">
        <div class="form-group">
          <label :for="'base_radius-' + index">Base Radius (mm): </label>
          <InputNumber v-model.number="group.base_radius" :id="'base_radius-' + index" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label :for="'base_offset-' + index">Base Offset (mm): </label>
          <InputNumber v-model.number="group.base_offset" :id="'base_offset-' + index" mode="decimal" :step="0.1" />
        </div>
        <!-- Add other Delta-specific fields here -->
      </template>
      
      <!-- Gantry-specific fields can be added here if needed -->
      
      <div class="form-group">
        <label :for="'world_limits_type-' + index">World Limits Type: </label>
        <SelectButton v-model="group.world_limits_type" :options="worldLimitsTypeOptions" :id="'world_limits_type-' + index" 
          optionLabel="label" optionValue="value" />
      </div>
      
      <!-- CylindricalZ-specific fields -->
      <template v-if="group.world_limits_type === 'CylindricalZ'">
        <div class="form-group">
          <label :for="'z_min-' + index">Z Min (mm): </label>
          <InputNumber v-model.number="group.z_min" :id="'z_min-' + index" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label :for="'z_max-' + index">Z Max (mm): </label>
          <InputNumber v-model.number="group.z_max" :id="'z_max-' + index" mode="decimal" :step="0.1" />
        </div>
        <div class="form-group">
          <label :for="'r_xy_max-' + index">R XY Max (mm): </label>
          <InputNumber v-model.number="group.r_xy_max" :id="'r_xy_max-' + index" mode="decimal" :step="0.1" />
        </div>
      </template>
      </div>
    </div>
  </div>
</template>

<script>
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import SelectButton from 'primevue/selectbutton';

export default {
  components: {
    Button,
    InputText,
    InputNumber,
    SelectButton
  },
  data() {
    return {
      groups: [],
      groupTypeOptions: [
        { label: 'Delta', value: 'Delta' },
        { label: 'Gantry', value: 'Gantry' }
      ],
      worldLimitsTypeOptions: [
        { label: 'CylindricalZ', value: 'CylindricalZ' }
        // Add other limit types if needed
      ]
    };
  },
  methods: {
    addGroup() {
      this.groups.push({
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
        base_offset: 60.0,
        // Add other default values here
      });
    },
    updateArrayField(index, field) {
      this.groups[index][field] = this.groups[index][field].split(',').map(Number);
    },
    updateGroupType(index) {
      // Reset group-specific fields when type changes
      if (this.groups[index].group_type === 'Delta') {
        this.groups[index].base_radius = 255.0;
        this.groups[index].base_offset = 60.0;
        // Initialize other Delta-specific fields
      } else if (this.groups[index].group_type === 'Gantry') {
        // Initialize Gantry-specific fields if needed
      }
    },
    generateConfig() {
      return {
        groups: this.groups.map(group => ({
          axs_idx_vec: group.axs_idx_vec,
          joint_pos_min_vec: group.joint_pos_min_vec,
          joint_pos_max_vec: group.joint_pos_max_vec,
          pos: group.pos,
          group_type: {
            [group.group_type]: group.group_type === 'Delta' ? {
              base_radius: group.base_radius,
              base_offset: group.base_offset,
              // Add other Delta-specific fields here
            } : {}
          },
          world_limits_type: {
            [group.world_limits_type]: {
              z_min: group.z_min,
              z_max: group.z_max,
              r_xy_max: group.r_xy_max
            }
          }
        }))
      };
    }
  }
};
</script>

<style scoped>
.group-manager {
  margin: 20px;
}
.group {
  margin: 10px 0;
  padding: 10px;
  border: 1px solid #ccc;
}
.group div {
  margin-bottom: 10px;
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