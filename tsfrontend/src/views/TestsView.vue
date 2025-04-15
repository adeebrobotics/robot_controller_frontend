<template>
  <div class="tests-view">
    <div class="test-navigation">
      <h1>Test Components</h1>
      <div class="test-links">
        <router-link 
          v-for="route in testRoutes" 
          :key="route.path" 
          :to="route.path"
          class="test-link"
        >
          {{ route.name }}
        </router-link>
      </div>
    </div>
    
    <div class="test-content" v-if="isTestRoute">
      <TestCard :title="currentTestName">
        <router-view></router-view>
      </TestCard>
    </div>
    <div v-else-if="route.path === '/tests'" class="test-placeholder">
      <p>Select a test component to view</p>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import TestCard from '@/components/tests/TestCard.vue'

export default defineComponent({
  name: 'TestsView',
  components: {
    TestCard
  },
  setup() {
    const router = useRouter()
    const route = useRoute()
    
    const testRoutes = router.getRoutes()
      .filter(route => route.path.startsWith('/tests/'))
      .map(route => ({
        path: route.path,
        name: route.name
      }))

    const isTestRoute = computed(() => {
      return route.path !== '/tests' && route.path.startsWith('/tests/')
    })

    const currentTestName = computed(() => {
      return route.name?.toString() || ''
    })

    return {
      testRoutes,
      currentTestName,
      isTestRoute,
      route
    }
  }
})
</script>

<style scoped>
.tests-view {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.test-navigation {
  margin-bottom: 30px;
}

.test-links {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  margin-top: 20px;
}

.test-link {
  text-decoration: none;
  color: #2c3e50;
  padding: 8px 16px;
  border-radius: 4px;
  background: #f5f5f5;
  transition: background 0.2s;
}

.test-link:hover {
  background: #e0e0e0;
}

.test-placeholder {
  text-align: center;
  padding: 40px;
  background: #f9f9f9;
  border-radius: 8px;
  color: #666;
}

.test-link:hover {
  background-color: #e0e0e0;
}
</style>
