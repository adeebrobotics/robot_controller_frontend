<script setup>
import { ref, onMounted } from 'vue'
import Tree from 'primevue/tree';
import { controllerStore } from '@/stores/controller_store';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';

import TheRuntime from './TheRuntime.vue';
import TheAxes from './TheAxis.vue';
import TheGroups from './TheGroups.vue';
import TheConveyor from './TheConveyor.vue';
import TheParts from './TheParts.vue';
import TheCamera from './TheCamera.vue';

// TODO: Update this properly with backend data (API) call?
// NOT USED: we pass data from parent, keeping for now
// let ardata_default = [{
//     'cid': 'arc0',
//     'key': 'arc0',
//     'label': 'Adeeb Robotics Controller',
//     'icon': null,
//     'children': [
//         {
//             'cid': 'ax0',
//             'key': 'arc0.ax0',
//             'label': 'Axis0',
//             'icon': null,
//             'children': []
//         },
//         {
//             'cid': 'ax1',
//             'key': 'arc0.ax1',
//             'label': 'Axis1',
//             'icon': null,
//             'children': []
//         },
//         {
//             'cid': 'ax2',
//             'key': 'arc0.ax2',
//             'label': 'Axis2',
//             'icon': null,
//             'children': []
//         },
//         {
//             'cid': 'delta_r0',
//             'key': 'arc0.delta_r0',
//             'label': 'Delta robot 0',
//             'icon': null,
//             'children': []
//         },
//         {
//             'cid': 'conv0',
//             'key': 'arc0.conv0',
//             'label': 'Conveyor 0',
//             'icon': null,
//             'children': []
//         },
//         {
//             'cid': 'cam0',
//             'key': 'arc0.cam0',
//             'label': 'Camera 0',
//             'icon': null,
//             'children': []
//         },
//         {
//             'cid': 'ethcat_master',
//             'key': 'arc0.ethcat_master',
//             'label': 'EtherCAT Master',
//             'icon': null,
//             'children': [
//                 {
//                     'cid': 'eth0',
//                     'key': 'arc0.ethcat_master.eth0',
//                     'label': 'Ethernet adapter',
//                     'icon': null,
//                     'children': [
//                         {
//                             'cid': 'drv0',
//                             'key': 'arc0.ethcat_master.eth0.drv0',
//                             'label': 'SGD7S-XXXX Drive 0',
//                             'icon': null,
//                             'children': [
//                                 {
//                                     'cid': 'rx',
//                                     'key': 'arc0.ethcat_master.eth0.drv0.rx',
//                                     'label': 'RxPDO',
//                                     'icon': null,
//                                     'children': []
//                                 },
//                                 {
//                                     'cid': 'tx',
//                                     'key': 'arc0.ethcat_master.eth0.drv0.tx',
//                                     'label': 'TxPDO',
//                                     'icon': null,
//                                     'children': []
//                                 }
//                             ]
//                         },
//                         {
//                             'cid': 'drv1',
//                             'key': 'arc0.ethcat_master.eth0.drv1',
//                             'label': 'SGD7S-XXXX Drive 1',
//                             'icon': null,
//                             'children': [
//                                 {
//                                     'cid': 'rx',
//                                     'key': 'arc0.ethcat_master.eth0.drv1.rx',
//                                     'label': 'RxPDO',
//                                     'icon': null,
//                                     'children': []
//                                 },
//                                 {
//                                     'cid': 'tx',
//                                     'key': 'arc0.ethcat_master.eth0.drv1.tx',
//                                     'label': 'TxPDO',
//                                     'icon': null,
//                                     'children': []
//                                 }
//                             ]
//                         },
//                         {
//                             'cid': 'drv2',
//                             'key': 'arc0.ethcat_master.eth0.drv2',
//                             'label': 'SGD7S-XXXX Drive 2',
//                             'icon': null,
//                             'children': [
//                                 {
//                                     'cid': 'rx',
//                                     'key': 'arc0.ethcat_master.eth0.drv2.rx',
//                                     'label': 'RxPDO',
//                                     'icon': null,
//                                     'children': []
//                                 },
//                                 {
//                                     'cid': 'tx',
//                                     'key': 'arc0.ethcat_master.eth0.drv2.tx',
//                                     'label': 'TxPDO',
//                                     'icon': null,
//                                     'children': []
//                                 }
//                             ]
//                         }
//                     ]
//                 }
//             ]
//         }
//     ]
// }]

const store = controllerStore()

// const props = defineProps({
//     compData: {
//         type: Array,
//         required: false,
//         default: []
//     }
// });

const expandedKeys = ref({});
const selectedKey = ref({});

onMounted(() => {
    // Expand the first controller
    // TODO: Make it expand the first controller instead of hardcoding
    expandedKeys.value = { 'arc0': true };
});

const emit = defineEmits(['nodeSelected']);

const onNodeSelect = (node) => {
    emit('nodeSelected', node);
};

const onNodeUnselect = (node) => {
    emit('nodeSelected', null);
};

const addNode = (node) => {
    switch (node.label) {
        case 'Axes':
            shownComp.value = TheAxes;
            break;
        case 'Groups':
            shownComp.value = TheGroups;
            break;
        case 'Conveyor':
            shownComp.value = TheConveyor;
            break;
        case 'Parts':
            shownComp.value = TheParts;
            break;
        case 'Camera':
            shownComp.value = TheCamera;
    }
    visible.value = true;
};  


const visible = ref(false);
const shownComp = ref(null);

</script>

<template>
    <div class="left-section w-1/4 p-4 bg-gray-200">
        <Tree id="ctree" :value="store.tree" v-model:expandedKeys="expandedKeys"
            v-model:selectionKeys="selectedKey"  selectionMode="single" 
            @nodeSelect="onNodeSelect" @nodeUnselect="onNodeUnselect"
         class="w-full">
            <template #default="slotProps">
                {{ slotProps.node.label }}
            </template>
            <template #empty="slotProps"> 
                <div class="node-container">
                    <Button icon="pi pi-plus" class="add-button" @click="addNode(slotProps.node)" />
                    <span class="node-label">{{ slotProps.node.label }}</span>
                </div>
            </template>
        </Tree>
    </div>

    <Dialog v-model:visible="visible" modal header="Add" :style="{ width: '25rem' }">
        <component :is="shownComp" />
    </Dialog>
</template>

<style scoped>

.node-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.node-label {
  flex-grow: 1;
}

.add-button {
  margin-right: 8px;
}
</style>