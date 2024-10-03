<script setup>
  import { ref } from 'vue';
  import StatusBar from '@/components/ControllerUI/StatusBar.vue';
  import CompTree from '@/components/ControllerUI/CompTree.vue';
  import MetaTop from '@/components/ControllerUI/MetaTop.vue';
  import MainWindow from '@/components/ControllerUI/MainWindow.vue';
  import Console from '@/components/ControllerUI/Console.vue';

  const selectedCompKey = ref("");

  const onNodeSelected = (node) => {
    selectedCompKey.value = node?.key || "none";
  }
</script>

<template>
  <main>
    <section class="p-4 py-10">
    <!-- Top Section -->
    <MetaTop />
    <div class="controller w-full max-w-7xl mx-auto flex">
      <!-- Left Section -->
      <CompTree @nodeSelected="onNodeSelected" />  
      <!-- Right Section -->
      <div class="right-section w-3/4 flex flex-col p-4 bg-gray-100">
        <!-- Middle Section -->
        <MainWindow :selectedCompKey="selectedCompKey" />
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
