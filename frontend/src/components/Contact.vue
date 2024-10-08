<template>
  <section class="p-4 py-20">
    <div class="mx-auto max-w-7xl w-full">
      <div class="grid lg:grid-cols-2 grid-cols-1 items-center">
        <AboutCard />
        <ContactForm />
      </div>
    </div>

  </section>
</template>

<script setup>
import ContactForm from './ContactForm.vue';
import AboutCard from './AboutCard.vue';
</script>

<style scoped>

</style>
