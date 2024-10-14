<!-- src/components/ActionButtons.vue -->
<script setup lang="ts">
import { defineProps, defineEmits } from 'vue';
import Button from 'primevue/button';

const props = defineProps<{
  editEnabled: boolean;
  newConfig: boolean;
}>();

const emit = defineEmits<{
  (e: 'update'): void;
  (e: 'cancel'): void;
  (e: 'create'): void;
}>();

</script>

<template>newConfig: {{ newConfig }}, editEnabled: {{ editEnabled }}
    <span class="button-container flex flex-row-reverse mt-4">
      <div>
        <Button class="mr-2 p-button-secondary" v-if="editEnabled" label="Cancel" @click="$emit('cancel')" />
        <Button class="mr-2 p-button-success" v-if="editEnabled && !newConfig" label="Update" @click="$emit('update')" />
        <Button class="mr-2 p-button-success" v-if="newConfig" label="Create" @click="$emit('create')" />
      </div>
    </span>
  </template>

<style scoped>
</style>

