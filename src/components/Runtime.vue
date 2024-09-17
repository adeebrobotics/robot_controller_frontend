<template>
    <div class="runtime-tab">
      <h2>Runtime Control</h2>
  
      <!-- Toggle Buttons for PreOp and Op Modes (Step 1.5) -->
      <div>
        <button :class="{'active': isPreOp}" @click="setPreOp">PreOp Mode</button>
        <button :class="{'active': isOp}" @click="setOp">Op Mode</button>
      </div>
  
      <!-- Initialize Network Button -->
      <button @click="initializeNetwork">Initialize Network</button>
    </div>
  </template>
  
  <script>
  export default {
    data() {
      return {
        isPreOp: true,  // PreOp mode is active by default after network initialization
        isOp: false     // Op mode is inactive by default
      };
    },
    methods: {
      // Set PreOp mode and send API call to Flask backend
      setPreOp() {
        this.isPreOp = true;
        this.isOp = false;
        this.$axios.post('/api/set_mode', { mode: 'PreOp' });
      },
      // Set Op mode and send API call to Flask backend
      setOp() {
        this.isOp = true;
        this.isPreOp = false;
        this.$axios.post('/api/set_mode', { mode: 'Op' });
      },
      // Initialize Network API call to Flask backend
      initializeNetwork() {
        this.$axios.post('/api/init_network')
          .then(response => {
            console.log('Network initialized:', response.data);
          })
          .catch(error => {
            console.error('Error initializing network:', error);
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
  </style>
  