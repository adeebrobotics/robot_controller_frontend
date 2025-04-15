<script setup lang="ts">
// import Head from '@/components/Head.vue.bak'
import MetaSettings from '@/components/MetaSettings.vue'
import ObjectsPane from '@/components/ObjectsPane.vue'
import RootPane from '@/components/RootPane.vue'
import Console from '@/components/Console.vue'
import StatusBar from '@/components/StatusBar.vue'
import LogoSticker from '@/components/LogoSticker.vue'

import Toolbar from 'primevue/toolbar'
import Button from 'primevue/button'

function toggleDarkMode() {
  document.documentElement.classList.toggle('app-dark-mode');
}

</script>

<template>
  <div class="flex flex-col h-screen">
    <!-- Header -->
    <!-- <Head /> -->

    <!-- Main Content -->
    <main class="flex-grow flex flex-col">
      <!-- Meta Settings -->
      <div class="flex h-[144px]">
        <LogoSticker />
        <div class="flex-grow">
          <Toolbar>
            <template #end>
              <Button @click="toggleDarkMode" icon="pi pi-palette" class="ml-2 h-3" text/>
            </template>
          </Toolbar>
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
          <RootPane />
          <!-- Console -->
          <Console />
        </div>
      </div>
    </main>

    <!-- Status Bar -->
    <StatusBar />
  </div>
</template>

<style scoped>
</style>