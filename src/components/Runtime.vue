<template>
  <div class="runtime-tab">
    <h2>Runtime Control</h2>

    <!-- Initialize Network Button -->
    <button @click="initializeNetwork">Initialize Network</button>

    <!-- Toggle Buttons for PreOp and Op Modes -->
    <div>
      <button :class="{'active': isPreOp}" @click="setPreOp" :disabled="!networkInitialized">PreOp Mode</button>
      <button :class="{'active': isOp}" @click="setOp" :disabled="!networkInitialized">Op Mode</button>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      isPreOp: false,  // PreOp mode initially off
      isOp: false,     // Op mode initially off
      networkInitialized: false  // Track if the network has been initialized
    }
  },
  methods: {
    // Initialize Network API call to Flask and automatically go to PreOp mode
    initializeNetwork() {
      this.$axios.post('/api/init_network')
        .then(response => {
          console.log('Network initialized:', response.data);
          this.networkInitialized = true;  // Enable the toggle buttons
          this.setPreOp();  // Automatically switch to PreOp mode
        })
        .catch(error => {
          console.error('Error initializing network:', error);
        });
    },
    // Set PreOp mode
    setPreOp() {
      this.isPreOp = true;
      this.isOp = false;
      this.$axios.post('/api/set_mode', { mode: 'PreOp' })
        .then(response => {
          console.log('Switched to PreOp mode:', response.data);
        })
        .catch(error => {
          console.error('Error switching to PreOp mode:', error);
        });
    },
    // Set Op mode
    setOp() {
      this.isOp = true;
      this.isPreOp = false;
      this.$axios.post('/api/set_mode', { mode: 'Op' })
        .then(response => {
          console.log('Switched to Op mode:', response.data);
        })
        .catch(error => {
          console.error('Error switching to Op mode:', error);
        });
    }
  }
}
</script>

<style scoped>
.active {
  background-color: blue;
  color: yellow;
}
button {
  margin: 5px;
}
</style>
