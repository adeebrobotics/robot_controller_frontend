<template>
  <div class="group-manager">
    <h2>Group Manager</h2>
    <button @click="addGroup">Add Group</button>
    <div v-for="(group, index) in groups" :key="index" class="group">
      <h3>Group {{ index + 1 }}</h3>
      <div>
        <label for="axs_idx_vec">Axes Indices: </label>
        <input v-model="group.axs_idx_vec" type="text" :id="'axs_idx_vec-' + index" @input="updateArrayField(index, 'axs_idx_vec')" />
      </div>
      <div>
        <label for="joint_pos_min_vec">Joint Position Min: </label>
        <input v-model="group.joint_pos_min_vec" type="text" :id="'joint_pos_min_vec-' + index" @input="updateArrayField(index, 'joint_pos_min_vec')" />
      </div>
      <div>
        <label for="joint_pos_max_vec">Joint Position Max: </label>
        <input v-model="group.joint_pos_max_vec" type="text" :id="'joint_pos_max_vec-' + index" @input="updateArrayField(index, 'joint_pos_max_vec')" />
      </div>
      <div>
        <label for="pos">Position: </label>
        <input v-model="group.pos" type="text" :id="'pos-' + index" @input="updateArrayField(index, 'pos')" />
      </div>
      <div>
        <label for="group_type">Group Type: </label>
        <select v-model="group.group_type" :id="'group_type-' + index" @change="updateGroupType(index)">
          <option value="Delta">Delta</option>
          <option value="Gantry">Gantry</option>
        </select>
      </div>
      
      <!-- Delta-specific fields -->
      <template v-if="group.group_type === 'Delta'">
        <div>
          <label for="base_radius">Base Radius (mm): </label>
          <input v-model.number="group.base_radius" type="number" :id="'base_radius-' + index" step="0.1" />
        </div>
        <div>
          <label for="base_offset">Base Offset (mm): </label>
          <input v-model.number="group.base_offset" type="number" :id="'base_offset-' + index" step="0.1" />
        </div>
        <!-- Add other Delta-specific fields here -->
      </template>
      
      <!-- Gantry-specific fields can be added here if needed -->
      
      <div>
        <label for="world_limits_type">World Limits Type: </label>
        <select v-model="group.world_limits_type" :id="'world_limits_type-' + index">
          <option value="CylindricalZ">CylindricalZ</option>
          <!-- Add other limit types if needed -->
        </select>
      </div>
      
      <!-- CylindricalZ-specific fields -->
      <template v-if="group.world_limits_type === 'CylindricalZ'">
        <div>
          <label for="z_min">Z Min (mm): </label>
          <input v-model.number="group.z_min" type="number" :id="'z_min-' + index" step="0.1" />
        </div>
        <div>
          <label for="z_max">Z Max (mm): </label>
          <input v-model.number="group.z_max" type="number" :id="'z_max-' + index" step="0.1" />
        </div>
        <div>
          <label for="r_xy_max">R XY Max (mm): </label>
          <input v-model.number="group.r_xy_max" type="number" :id="'r_xy_max-' + index" step="0.1" />
        </div>
      </template>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      groups: []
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
</style>