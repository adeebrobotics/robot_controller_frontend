<template>
  <div class="h-[250px] bg-gray-800 text-white p-4 overflow-y-auto font-mono">
    <h3 class="text-lg font-semibold mb-2">Console</h3>
    <div v-html="consoleStore.output" class="whitespace-pre-wrap"></div>
  </div>
</template>

<script setup lang="ts">
import { useConsoleStore } from '@/stores/console'

const consoleStore = useConsoleStore()
</script>

<style scoped>
:deep(pre) {
  margin: 0;
  white-space: pre-wrap;
  word-wrap: break-word;
}
</style>
