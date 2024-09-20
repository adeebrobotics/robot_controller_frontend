<template>
  <div class="runtime-tab">
    <img src="@/assets/ADEEB-ROBOTICS-LOGO.png" alt="Adeeb Robotics Logo" class="logo" />

    <h2>Runtime Control</h2>

    <!-- Initialize Network Button -->
    <button @click="initializeNetwork">Initialize Network</button>

    <!-- Toggle Buttons for PreOp and Op Modes -->
    <div>
      <button :class="{'active': isPreOp}" @click="setPreOp" :disabled="!networkInitialized">PreOp Mode</button>
      <button :class="{'active': isOp}" @click="setOp" :disabled="!networkInitialized">Op Mode</button>
    </div>

    <!-- Add buttons to scan for slaves and get information -->
    <div>
      <button @click="getNumberOfSlaves" :disabled="!networkInitialized">Get Number of Slaves</button>
      <div v-if="numSlaves !== null">Number of Slaves: {{ numSlaves }}</div>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      isPreOp: false,
      isOp: false,
      networkInitialized: false,  // Track if the network has been initialized
      numSlaves: null  // Track number of slaves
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
    },

    // Get the number of slaves from Flask API
    getNumberOfSlaves() {
      this.$axios.get('/api/get_number_of_slaves')
        .then(response => {
          this.numSlaves = response.data.slaves;
        })
        .catch(error => {
          console.error('Error getting number of slaves:', error);
        });
    }
  }
}
</script>

<style scoped>
.logo {
  max-width: 200px; /* Adjust size as per your need */
  margin-bottom: 20px; /* Spacing between the logo and the rest of the content */
}

.active {
  background-color: blue;
  color: yellow;
}

button {
  margin: 5px;
}
.active {
  background-color: blue;
  color: yellow;
}
button {
  margin: 5px;
}
</style>
