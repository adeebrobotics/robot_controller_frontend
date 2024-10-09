import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import AxisInfo from '@/components/ControllerUI/AxisInfo.vue'

const sample = {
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
        "network_idx": 0,
        "direction": 'straight',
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

const empty = {
  "ethernet": {
    "prioritize_usr_space_eth_drv": true
  },
  "ethercat": {
    "esi_file_path": "ESI/",
    "prioritize_esi_config": true,
    "cycle_time": 4000,
    "shift_time": 30
  },
  "axes": [],
  "groups": [],
  "cameras": [],
  "conveyors": [],
  "parts": []
}

const sample_tree1 = [{
    'cid': 'arc0',
    'key': 'arc0',
    'label': 'Adeeb Robotics Controller',
    'icon': null,
    'type': null,
    'children': [
        {
            'cid': 'ax0',
            'key': 'arc0.ax0',
            'label': 'Axis0',
            'icon': null,
            'type': 'Axis',
            'children': []
        },
        {
            'cid': 'ax1',
            'key': 'arc0.ax1',
            'label': 'Axis1',
            'icon': null,
            'type': 'Axis',
            'children': []
        },
        {
            'cid': 'ax2',
            'key': 'arc0.ax2',
            'label': 'Axis2',
            'icon': null,
            'type': 'Axis',
            'children': []
        },
        {
            'cid': 'delta_r0',
            'key': 'arc0.delta_r0',
            'label': 'Delta robot 0',
            'icon': null,
            'type': 'Group',
            'children': []
        },
        {
            'cid': 'conv0',
            'key': 'arc0.conv0',
            'label': 'Conveyor 0',
            'icon': null,
            'type': 'Conveyor',
            'children': []
        },
        {
            'cid': 'cam0',
            'key': 'arc0.cam0',
            'label': 'Camera 0',
            'icon': null,
            'type': 'Camera',
            'children': []
        },
        {
            'cid': 'ethcat_master',
            'key': 'arc0.ethcat_master',
            'label': 'EtherCAT Master',
            'icon': null,
            'children': [
                {
                    'cid': 'eth0',
                    'key': 'arc0.ethcat_master.eth0',
                    'label': 'Ethernet adapter',
                    'icon': null,
                    'children': [
                        {
                            'cid': 'drv0',
                            'key': 'arc0.ethcat_master.eth0.drv0',
                            'label': 'SGD7S-XXXX Drive 0',
                            'icon': null,
                            'children': [
                                {
                                    'cid': 'rx',
                                    'key': 'arc0.ethcat_master.eth0.drv0.rx',
                                    'label': 'RxPDO',
                                    'icon': null,
                                    'children': []
                                },
                                {
                                    'cid': 'tx',
                                    'key': 'arc0.ethcat_master.eth0.drv0.tx',
                                    'label': 'TxPDO',
                                    'icon': null,
                                    'children': []
                                }
                            ]
                        },
                        {
                            'cid': 'drv1',
                            'key': 'arc0.ethcat_master.eth0.drv1',
                            'label': 'SGD7S-XXXX Drive 1',
                            'icon': null,
                            'children': [
                                {
                                    'cid': 'rx',
                                    'key': 'arc0.ethcat_master.eth0.drv1.rx',
                                    'label': 'RxPDO',
                                    'icon': null,
                                    'children': []
                                },
                                {
                                    'cid': 'tx',
                                    'key': 'arc0.ethcat_master.eth0.drv1.tx',
                                    'label': 'TxPDO',
                                    'icon': null,
                                    'children': []
                                }
                            ]
                        },
                        {
                            'cid': 'drv2',
                            'key': 'arc0.ethcat_master.eth0.drv2',
                            'label': 'SGD7S-XXXX Drive 2',
                            'icon': null,
                            'children': [
                                {
                                    'cid': 'rx',
                                    'key': 'arc0.ethcat_master.eth0.drv2.rx',
                                    'label': 'RxPDO',
                                    'icon': null,
                                    'children': []
                                },
                                {
                                    'cid': 'tx',
                                    'key': 'arc0.ethcat_master.eth0.drv2.tx',
                                    'label': 'TxPDO',
                                    'icon': null,
                                    'children': []
                                }
                            ]
                        }
                    ]
                }
            ]
        }
    ]
}]

const create_tree = (parent_key, controller) => {
    // TODO: this method has to change is there are more than one controller
    // TODO: does this edit the empty dict? deep copy?
    // if that's the case, return a copy from getEmpty()

    // TODO: The parent_key.comp is not set properly, no biggie, but fix later

    // create a copy of the empty dict and setup the proper structure before copying 
    // the values over
    // const parent_key = 'arc0';

    function update_comp(parent_key, comp, comp_lbl, comp_name, idx) {
      // overwrite the id if it exists in the component
      idx = idx < 0 ? comp.id : idx;
      return {
        ...comp,
        id: idx,
        key: parent_key + '.' + comp_name + idx,
        label: comp_lbl + ' ' + idx,
        type: comp_lbl,
      }
    }

    const update_axis = (pkey, axis, idx) => update_comp(pkey, axis, 'Axis', 'ax', idx);
    const update_group = (pkey, group, idx) => update_comp(pkey, group, 'Group', 'grp', idx);
    const update_cam = (pkey, cam) => update_comp(pkey, cam, 'Camera', 'cam', -1);
    const update_conv = (pkey, conv, idx) => update_comp(pkey, conv, 'Conveyor', 'conv', idx);
    const update_part = (pkey, part, idx) => update_comp(pkey, part, 'Part', 'part', idx);

    const val = [];
    val.push({
        key: parent_key + '.axs',
        label: 'Axes',
        children: controller.axes.map((axis, idx) => update_axis(parent_key, axis, idx)),
        type: 'Axis',
    });
    val.push({
      key: parent_key + '.groups',
      label: 'Groups',
      children: controller.groups.map((grp, idx) => update_group(parent_key, grp, idx)),
      type: 'Group',
    });
    val.push({
      key: parent_key + '.cams',
      label: 'Cameras',
      // Cameras already have IDs, so no need to use the index as the id.
      children: controller.cameras.map((cam, _) => update_cam(parent_key, cam)),
      type: 'Camera',
    });
    val.push({
      key: parent_key + '.convs',
      label: 'Conveyors', 
      children: controller.conveyors.map((conv, idx) => update_conv(parent_key, conv, idx)),
      type: 'Conveyor',
    });
    val.push({
      key: parent_key + '.parts',
      label: 'Parts',
      children: controller.parts.map((part, idx) => update_part(parent_key, part, idx)),
      type: 'Part',
    });

    val.push({ ...controller.ethernet, ...{
        key: parent_key + '.eth0',
        label: 'Ethernet Adapter'
    } });
    val.push({ ...controller.ethercat, ...{
        key: parent_key + '.ethcat0',
        label: 'EtherCAT Master'
    } });

    console.log(val);

    return [{
      key: parent_key,
      label: 'Adeeb Robotics Controller',
      children: val, 
    }];
}

const _find_node_by_key = (tree, key) => {
  for (const node of tree) {
    // Check if the current node's key matches the search key
    if (node.key === key) {
      return node;
    }
    
    // If the node has children, recursively search in the children
    if (node.children) {
      const foundNode = _find_node_by_key(node.children, key);
      if (foundNode) {
        return foundNode; // Return the found node if it exists
      }
    }
  }
  return null; // Return null if the key is not found in the tree
}

/* Axis functions */
const _add_axis = (info, parent) => {
  // Set the ID according to the next available slot
  info.id = parent.length;
  parent.push({
    enco_offst: info.enco_offst,
    gear_ratio: info.gear_ratio,
    network_idx: info.network_idx,
    direction: info.direction
  });
  return true;
}
const _update_axis = (info, parent) => {
  console.log(info);
  if (parent && info.id >= 0 && info.id < parent.length) {
    parent[info.id] = { 
      // TODO: Check is these are correct mappings
      enco_offst: info.enco_offst,
      gear_ratio: info.gear_ratio,
      network_idx: info.network_idx,
      direction: info.direction
    };
    return true;
  }
  else return false;
}

/* Conveyor functions */
const _add_conv = (info, parent) => {
  // Set the ID according to the next available slot
  info.id = parent.length;
  parent.push({
    width: info.width,
    length: info.length,
    cam_idx_vec: info.cam_idx_vec,
    pos: info.pos
  });
  return true;
}
const _update_conv = (info, parent) => {
  if (parent && info.id >= 0 && info.id < parent.length) {
    parent[info.id] = {
      width: info.width,
      length: info.length,
      cam_idx_vec: info.cam_idx_vec,
      pos: info.pos
    };
    return true;
  }
  else return false;
}

/* Part functions */
const _add_part = (info, parent) => {
  // Set the ID according to the next available slot
  info.id = parent.length;
  parent.push({
    width: info.width,
    length: info.length,
    height: info.height,
    mass: info.mass,
    inertia_zz: info.inertia_zz,
    label: info.label,
    max_linear_error: info.max_linear_error
  });
  return true;
}
const _update_part = (info, parent) => {
  if (parent && info.id >= 0 && info.id < parent.length) {
    // Validate!
    parent[info.id] = {
      width: info.width,
      length: info.length,
      height: info.height,
      mass: info.mass,
      inertia_zz: info.inertia_zz,
      label: info.label,
      max_linear_error: info.max_linear_error
    };
    return true;
  }
  else return false;
}

/* Camera functions */
const _add_cam = (info, parent) => {
  // Do we need to validate ID?
  parent.push({
    ...info
  });
  return true;
}
const _update_cam = (info, parent) => {
  function findCamIdx(id) {
    for (const [idx, cam] of parent.entries()) {
      if (cam.id === id) return idx;
    }
    return -1;
  }
  var camIdx = findCamIdx(info.id);
  if (camIdx != -1) {
    parent[camIdx] = {
      ...info
    }
    return true;
  }
  return false;
}

/* Group functions */
const _add_group = (info, parent) => {
  // Set the ID according to the next available slot
  info.id = parent.length;
  parent.push({
    ...info
  });
  return true;
}
const _update_group = (info, parent) => {
  // TODO: which way should we do this? this seem more work,
  //  but better extensible?
  function findGrpIdx(id) {
    for (const [idx, grp] of parent.entries()) {
      if (grp.id === id) return idx;
    }
    return -1;
  }
  var grpIdx = findGrpIdx(info.id);
  if (grpIdx != -1) {
    parent[grpIdx] = {
      ...info
    }
    return true;
  }
  return false;
}

/* General component functions */
const _add_comp = (info, controller) => {
  var parent_node = null;
  if(info.type === 'Axis') { parent_node = controller.axes; return _add_axis(info, parent_node); }
  else if(info.type === 'Group') { parent_node = controller.groups; return _add_group(info, parent_node); }
  else if(info.type === 'Camera') { parent_node = controller.cameras; return _add_cam(info, parent_node); }
  else if(info.type === 'Conveyor') { parent_node = controller.conveyors; return _add_conv(info, parent_node); }
  else if(info.type === 'Part') { parent_node = controller.parts; return _add_part(info, parent_node); }

  controller.axes
  return true;
}
const _update_comp = (info, controller) => {
  var parent_node = null;
  if(info.type === 'Axis') { parent_node = controller.axes; return _update_axis(info, parent_node); }
  else if(info.type === 'Group') { parent_node = controller.groups; return _update_group(info, parent_node); }
  else if(info.type === 'Camera') { parent_node = controller.cameras; return _update_cam(info, parent_node); }
  else if(info.type === 'Conveyor') { parent_node = controller.conveyors; return _update_conv(info, parent_node); }
  else if(info.type === 'Part') { parent_node = controller.parts; return _update_part(info, parent_node); }

  else return false;
}
const _remove_comp = (info, controller) => {
  // TODO: validate
  const _find_parent = (info) => {
    if (info.type === 'Axis') return controller.axes;
    else if (info.type === 'Group') return controller.groups;
    else if (info.type === 'Camera') return controller.cameras;
    else if (info.type === 'Conveyor') return controller.conveyors;
    else if (info.type === 'Part') return controller.parts;
  }

  const parent = _find_parent(info);
  if (info.id >= 0 && info.id < parent.length) {
    parent.splice(info.id, 1);
    return true;
  } else {
    return false;
  }
}

export const controllerStore = defineStore('controller', () => {
  const controller = ref([empty]);
  const parent_key = ref('arc0');
  // TODO: this has to change if there are more than one controller
  const tree = computed(() =>create_tree(parent_key.value, controller.value[0]));

  const getAxes = () => find_node_by_key(parent_key.value + '.axs');
  const getGroups = () => find_node_by_key(parent_key.value + '.groups');
  const getCameras = () => find_node_by_key(parent_key.value + '.cams');
  const getConveyors = () => find_node_by_key(parent_key.value + '.convs');
  const getParts = () => find_node_by_key(parent_key.value + '.parts');

  const find_node_by_key = (key) => _find_node_by_key(tree.value, key);

  const addComp = (compInfo) => _add_comp(compInfo, controller.value[0])
  const updateComp = (compInfo) => _update_comp(compInfo, controller.value[0])
  const removeComp = (compInfo) => _remove_comp(compInfo, controller.value[0])
  return { controller, tree, 
    getAxes, getGroups, getCameras, getConveyors, getParts, find_node_by_key,
    addComp, updateComp, removeComp }
})