import Runtime from './components/Runtime.vue';

<template>
  <div>
    <div class="tabs">
      <button @click="activeTab = 'runtime'">Runtime</button>
      <button @click="activeTab = 'about'">About</button>
    </div>

    <div v-if="activeTab === 'runtime'">
      <Runtime />
    </div>
    <div v-if="activeTab === 'about'">
      <About />
    </div>
  </div>
</template>

<script>
import Runtime from './components/Runtime.vue';
import About from './components/About.vue';

export default {
  components: {
    Runtime,
    About
  },
  data() {
    return {
      activeTab: 'runtime'
    }
  }
}
</script>
