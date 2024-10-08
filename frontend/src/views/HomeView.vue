<script setup>
import Banner from '../components/Banner.vue'
import Solutions from '../components/Solutions.vue'
import Team from '../components/Team.vue' 
import Contact from '../components/Contact.vue'
import Footer from '../components/Footer.vue'
</script>

<template>
  <main class="mx-auto border border-gray-300 bg-gray-100 max-w-screen-2xl">
    <Banner />
    <div class="container mx-auto">
      <Solutions />
      <Team />
      <Contact />
    </div>
    <Footer />
  </main>
</template>

<style scoped>
.container {
  /* max-width: 1200px; */
  width: 100%; /* Set the desired width */
  height: 100%; /* Set the desired height */
  background-color: rgba(255, 255, 255, 0);
  background-blend-mode: lighten;
  background-image: url('@/assets/bg_layer1.png'); /* Path to your image */
  background-size: cover; /* Cover the entire div */
  background-position: center; /* Center the image */
  background-repeat: no-repeat; /* Prevent the image from repeating */

}
</style>