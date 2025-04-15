import { createRouter, createWebHistory } from 'vue-router'
import MainView from '@/views/MainView.vue'
import { testRoutes } from '@/router/tests/test-routes'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: MainView
    },
    testRoutes
  ]
})

export default router
