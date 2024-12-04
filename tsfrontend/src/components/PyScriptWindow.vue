<template>
    <div class="iframe-container">
      <iframe src="pyscript/index.html" class="iframe" ref="scriptFrame"></iframe>
    </div>
  </template>
  
  <script setup lang="ts">
  import { ref, onMounted, onUnmounted } from 'vue'
  import { useConsoleStore } from '@/stores/console'

  const consoleStore = useConsoleStore()
  
  // Handle messages from iframe
  const handleMessage = (event: MessageEvent) => {
    if (event.data.type === 'pyscript-output') {
      consoleStore.updateOutput(event.data.content)
    }
  }

  // Setup and cleanup message listener
  onMounted(() => {
    window.addEventListener('message', handleMessage)
  })

  onUnmounted(() => {
    window.removeEventListener('message', handleMessage)
  })
  </script>
  
  <style scoped>
  .iframe-container {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 400px;
    width: 100%;
  }
  
  .iframe {
    flex: 1;
    width: 100%;
    border: none;
  }
  </style>