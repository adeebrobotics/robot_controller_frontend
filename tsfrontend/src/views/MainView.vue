<script setup lang="ts">
import Head from '../components/Head.vue'
import MetaSettings from '../components/MetaSettings.vue'
import ObjectsPane from '../components/ObjectsPane.vue'
import ContentPane from '../components/ContentPane.vue'
import Console from '../components/Console.vue'
import StatusBar from '../components/StatusBar.vue'
import LogoSticker from '../components/LogoSticker.vue'

</script>

<template>
  <div class="flex flex-col h-screen">
    <!-- Header -->
    <!-- <Head /> -->

    <!-- Main Content -->
    <main class="flex-grow flex flex-col">
      <!-- Meta Settings -->
      <div class="flex">
        <LogoSticker />
        <div class="flex-grow">
          <MetaSettings />
        </div>
      </div>

      <!-- Data Section -->
      <div class="flex-grow flex">
        <!-- Left Pane -->
        <ObjectsPane />

        <!-- Right Pane -->
        <div class="flex-grow flex flex-col">
          <!-- Content -->
          <ContentPane />

          <!-- Console -->
           <!-- TODO: NOTE: We might only need the console for the scripting window. 
                      So remove this for now.  -->
          <!-- <Console /> -->
        </div>
      </div>
    </main>

    <!-- Status Bar -->
    <StatusBar />
  </div>
</template>


<style scoped>
</style>