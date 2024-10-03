<script setup>
  import { ref } from 'vue';
  import StatusBar from '@/components/ControllerUI/StatusBar.vue';
  import CompTree from '@/components/ControllerUI/CompTree.vue';
  import MetaTop from '@/components/ControllerUI/MetaTop.vue';
  import MainWindow from '@/components/ControllerUI/MainWindow.vue';
  import Console from '@/components/ControllerUI/Console.vue';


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
  const compData = ref(ardata_default);
  const selectedComp = ref({});
  const displayComp = ref(null);

  // Find node in compData by key
  const findNode = (key) => {
    for (let i = 0; i < compData.value.length; i++) {
      const node = compData.value[i];
      if (node.key === key) {
        return node;
      }
    }
    return null;
  }

  const onNodeSelected = (node) => {
    if (node) {
      console.log(node);
      selectedComp.value = node;
      displayComp.value = findNode(selectedComp.value.key);
    }
  }

  // Select the first component on load
  selectedComp.value = findNode("arc0");

</script>

<template>
  <main>
    <section class="p-4 py-10">
    <!-- Top Section -->
    <MetaTop />
    <div class="controller w-full max-w-7xl mx-auto flex">
      <!-- Left Section -->
      <CompTree @nodeSelected="onNodeSelected" :compData="compData" />  
      <!-- Right Section -->
      <div class="right-section w-3/4 flex flex-col p-4 bg-gray-100">
        <!-- Middle Section -->
        <MainWindow :selectedComp="selectedComp" />
        <!-- Bottom Section -->
        <Console />
      </div>
    </div>
    <StatusBar />
  </section>
</main>
</template>

<style>
/* @media (min-width: 1024px) {
  .about {
    min-height: 100vh;
    display: flex;
    align-items: center;
  }
} */
</style>
