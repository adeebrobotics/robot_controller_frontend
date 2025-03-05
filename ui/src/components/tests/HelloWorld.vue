<template>
  <div class="hello-world">
    <h2>Hello World Component</h2>
    <div class="message">{{ msg }}</div>
    <button @click="toggleMessage">Toggle Message</button>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue'

export default defineComponent({
  name: 'HelloWorld',
  setup() {
    const msg = ref('Hello, Vue 3!')
    
    const toggleMessage = () => {
      msg.value = msg.value === 'Hello, Vue 3!' ? 'Goodbye, Vue 3!' : 'Hello, Vue 3!'
    }

    return {
      msg,
      toggleMessage
    }
  }
})
</script>

<style scoped>
.hello-world {
  padding: 20px;
  text-align: center;
}

.message {
  margin: 20px 0;
  font-size: 1.5em;
  color: #42b983;
}

button {
  padding: 8px 16px;
  background-color: #42b983;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

button:hover {
  background-color: #3aa876;
}
</style>
