<script setup lang="ts">
import { defineProps } from 'vue';
import type { GantryType } from '@/stores/controller';

const props = defineProps<{
  gantryConfig: GantryType;
  editEnabled: boolean;
}>();

</script>

<template>
  <div class="form-gtype-gantry">
    <!-- Add your Gantry configuration fields here -->
    <p>Gantry configuration fields go here.</p>
  </div>
</template>

<style scoped>
.form-group {
  display: flex;
  flex-direction: column; /* Stack label and input vertically */
}
</style>

