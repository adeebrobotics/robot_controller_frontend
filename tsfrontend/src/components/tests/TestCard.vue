<template>
  <div class="test-card">
    <div class="test-card-header">
      <h2>{{ title }}</h2>
      <button class="close-button" @click="handleClose">×</button>
    </div>
    <div class="test-card-content">
      <slot></slot>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { useRouter } from 'vue-router'

export default defineComponent({
  name: 'TestCard',
  props: {
    title: {
      type: String,
      required: true
    }
  },
  setup() {
    const router = useRouter()

    const handleClose = () => {
      router.push('/tests')
    }

    return {
      handleClose
    }
  }
})
</script>

<style scoped>
.test-card {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  margin: 20px 0;
  overflow: hidden;
}

.test-card-header {
  background: #f5f5f5;
  padding: 12px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #eee;
}

.test-card-header h2 {
  margin: 0;
  font-size: 1.2rem;
}

.close-button {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #666;
  padding: 0 8px;
  line-height: 1;
}

.close-button:hover {
  color: #000;
}

.test-card-content {
  padding: 20px;
}
</style>
