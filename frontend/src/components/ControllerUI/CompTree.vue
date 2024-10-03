<script setup>
import { ref, onMounted } from 'vue'
import Tree from 'primevue/tree';

let ardata_default = [{
    'cid': 'arc0',
    'key': 'arc0',
    'label': 'Adeeb Robotics Controller',
    'icon': null,
    'children': [
        {
            'cid': 'ax0',
            'key': 'arc0.ax0',
            'label': 'Axis0',
            'icon': null,
            'children': []
        },
        {
            'cid': 'ax1',
            'key': 'arc0.ax1',
            'label': 'Axis1',
            'icon': null,
            'children': []
        },
        {
            'cid': 'ax2',
            'key': 'arc0.ax2',
            'label': 'Axis2',
            'icon': null,
            'children': []
        },
        {
            'cid': 'delta_r0',
            'key': 'arc0.delta_r0',
            'label': 'Delta robot 0',
            'icon': null,
            'children': []
        },
        {
            'cid': 'conv0',
            'key': 'arc0.conv0',
            'label': 'Conveyor 0',
            'icon': null,
            'children': []
        },
        {
            'cid': 'cam0',
            'key': 'arc0.cam0',
            'label': 'Camera 0',
            'icon': null,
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

// TODO: Update this properly with backend data
const arc = ref([]);
onMounted(() => {
    arc.value = ardata_default;
});
</script>

<template>
    <div class="left-section w-1/4 p-4 bg-gray-200">
        <!-- <h2 class="text-xl font-bold">Adeeb Robotics Controller</h2> -->
        <Tree id="ctree" :value="arc"  class="w-full "></Tree>
         
        <!-- <span>what?
            {{ arc }}
        </span> -->
        <!-- Add content for Adeeb Robotics Controller here -->
    </div>
</template>