<template>
    <div class="iframe-container">
      <iframe src="pyscript/index.html" class="iframe" ></iframe>
    </div>
  </template>
  
  <script setup lang="ts">
  </script>
  
  <style scoped>
  .iframe-container {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 400px; /* TODO: This is a hack, try to make the window take full height */
    width: 100%;
  }
  
  .iframe {
    flex: 1;
    width: 100%;
    border: none;
  }
  </style>