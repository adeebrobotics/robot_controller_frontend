<script setup>
import { computed } from 'vue';
import PrismTextArea from './PrismTextArea.vue';
import MetaTop from './MetaTop.vue';
import EditorAce from './EditorAce.vue';
import TheRuntime from './TheRuntime.vue';
import TheAxes from './TheAxis.vue';
import TheGroups from './TheGroups.vue';
import TheConveyor from './TheConveyor.vue';
import TheParts from './TheParts.vue';
import TheCamera from './TheCamera.vue';

const props = defineProps({
    selectedComp: {
        type: {},
        required: false,
        default: {}
    }
});

const componentMap = {
    'none': null,
    'arc0': EditorAce, //PrismTextArea,
    'arc0.ax1': MetaTop
};

const ethrcat_default = {
  "ethernet": {
    "prioritize_usr_space_eth_drv": true
  },
  "ethercat": {
    "esi_file_path": "ESI/",
    "prioritize_esi_config": true,
    "cycle_time": 4000,
    "shift_time": 30
  },
  "axes": [
    {
      "enco_offst": 0,
      "gear_ratio": 50.0,
      "network_idx": 0
    },
    {
      "enco_offst": 0,
      "gear_ratio": 50
    },
    {
      "enco_offst": 0,
      "gear_ratio": 50
    },
    {
      "enco_offst": 0,
      "gear_ratio": 10
    },
    {
      "enco_offst": 0,
      "gear_ratio": 10
    }
  ],
  "groups": [
    {
      "axs_idx_vec": [0, 1, 2, 3],
      "joint_pos_min_vec": [-45, -45, -45, -91],
      "joint_pos_max_vec": [90, 90, 90, 91],
      "pos": [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
      "world_limits_type": {
        "CylindricalZ": {
          "z_min": 665.0,
          "z_max": 820.0,
          "r_xy_max": 400.0
        }
      },
      "group_type": {
        "Delta": {
          "base_radius": 255.0,
          "base_offset": 60.0,
          "upper_arm_length": 416.92325433,
          "lower_arm_length": 808.0,
          "platform_offset": 65.0,
          "platform_radius": 76.0,
          "motor_angles": [0.0, 120, 240],
          "upper_arm_mass": 3.09,
          "lower_arm_mass": 0.815,
          "lower_plate_mass": 0.828,
          "upper_arm_cm_radius": 135.66,
          "upper_arm_cm_inertia": 88819.45
        }
      }
    },
    {
      "axs_idx_vec": [0, 1, 2, 3],
      "joint_pos_min_vec": [-45, -45, -45, -91],
      "joint_pos_max_vec": [90, 90, 90, 91],
      "pos": [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
      "group_type": {
        "Gantry": {}
      }
    }
  ],
  "cameras": [
    {
      "id": "Basler-23095347",
      "exposure_time": 30000,
      "pixel_size": 3.45,
      "focal_length": 3.5,
      "pos": [0.0, 580.0, -200.0, 35.0, 0.0, 0.0]
    }
  ],
  "conveyors": [
    {
      "width": 300.0,
      "length": 1030.0,
      "cam_idx_vec": [0],
      "pos": [-530.0, -160.0, 665.40, 0.0, 0.0, 0.5]
    }
  ],
  "parts": [
    {
      "width": 54.0,
      "length": 70.0,
      "height": 0.0,
      "mass": 0.1,
      "inertia_zz": 1.0,
      "label": "alphabetic",
      "max_linear_error": 15.0
    }
  ]
}

const currentComponent = computed(() => {
  var node = props.selectedComp;
    switch (node.label) {
      case 'Axes':
          return TheAxes;
      case 'Groups':
          return TheGroups;
      case 'Conveyors':
          return TheConveyor;
      case 'Parts':
          return TheParts;
      case 'Cameras':
          return TheCamera;
      default:
        return componentMap[props.selectedComp.key] || null;
    }
});

</script>

<template>
    <div class="data-window flex-grow p-4 bg-white shadow-md my-4 h-full">
        <h2 class="text-xl font-bold bg-gray-100 p-1">{{ selectedComp.label }}</h2>
        <component :is="currentComponent" />
    </div>
</template>

<style scoped>

</style>

