<script setup>
  import StatusBar from '@/components/ControllerUI/StatusBar.vue';
  import Tree from '@/components/ControllerUI/Tree.vue';
  import MetaTop from '@/components/ControllerUI/MetaTop.vue';
  import MainWindow from '@/components/ControllerUI/MainWindow.vue';
  import Console from '@/components/ControllerUI/Console.vue';
</script>

<template>
  <main>
    <section class="p-4 py-10" >
    <div class="controller w-full max-w-7xl mx-auto flex">
      <!-- Left Section -->
      <Tree />
      <!-- Right Section -->
      <div class="right-section w-3/4 flex flex-col p-4 bg-gray-100">
        <!-- Top Section -->
        <MetaTop />
        <!-- Middle Section -->
        <MainWindow />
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
