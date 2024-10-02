<script setup>
defineProps({
  msg: {
    type: String,
    required: true
  }
})
</script>

<template>
  <div class="greetings">
    <h1 class="blue">{{ msg }}</h1>
    <h3>Your Partner for Pick and Place Solutions</h3>
  </div>
</template>

<style scoped></style>
