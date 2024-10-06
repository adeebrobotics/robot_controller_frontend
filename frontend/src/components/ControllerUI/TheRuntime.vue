<template>
  <div class="runtime-tab flex">
    <h2 class="mx-4 my-auto">Runtime Control: </h2>

    <!-- Toggle Buttons for PreOp and Op Modes -->
    <span>
      <SelectButton v-model="mode" :options="options" @update:modelValue="setMode" :allowEmpty="false" />
      <!-- <Button :class="{'p-button-success': isPreOp}" label="PreOp Mode" @click="setPreOp" />
      <Button :class="{'p-button-success': isOp}" label="Op Mode" @click="setOp" /> -->
      
    <!-- Initialize Network Button -->
    <Button label="Initialize Network" @click="initializeNetwork" :disabled="initDone" />
  </span>
  </div>
</template>

<script>
import SelectButton from 'primevue/selectbutton';
import Button from 'primevue/button';

export default {
  components: {
    Button,
    SelectButton
  },
  data() {
    return {
      options: ['PreOp Mode', 'Op Mode'],
      mode: 'PreOp Mode',     // Op mode is inactive by default
      initDone: false,
    };
  },
  methods: {
    // Set PreOp mode and send API call to Flask backend
    setMode(mode) {
      this.mode = mode;
      if (mode === 'PreOp Mode') {
        this.$axios.post('/api/set_mode', { mode: 'PreOp' })
        .then(response => {}).catch(error => {
          console.error('Error setting mode:', error);
        });
      } else {
        this.$axios.post('/api/set_mode', { mode: 'Op' })
        .then(response => {}).catch(error => {
          console.error('Error setting mode:', error);
        });
      }
    },
    // Initialize Network API call to Flask backend
    initializeNetwork() {
      // TODO for testing only
      this.initDone = true;
      this.$axios.post('/api/init_network')
        .then(response => {
          console.log('Network initialized:', response.data);
        })
        .catch(error => {
          this.initDone = true;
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
