<template>
  <div class="runtime-tab">
    <h2>Runtime Control</h2>

    <!-- Toggle Buttons for PreOp and Op Modes -->
    <div>
      <Button :class="{'p-button-success': isPreOp}" label="PreOp Mode" @click="setPreOp" />
      <Button :class="{'p-button-success': isOp}" label="Op Mode" @click="setOp" />
    </div>

    <!-- Initialize Network Button -->
    <Button label="Initialize Network" @click="initializeNetwork" />
  </div>
</template>

<script>
import Button from 'primevue/button';

export default {
  components: {
    Button
  },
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
.p-button-success {
  background-color: blue !important;
  color: yellow !important;
}
</style>
