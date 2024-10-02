import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import TheAxis from '@/components/TheAxis.vue';
import TheDeltaRobot from '@/components/TheDeltaRobot.vue';
import TheConveyor from '@/components/TheConveyor.vue';
import TheCamera from '@/components/TheCamera.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/axis',
      component: TheAxis
    },
    {
      path: '/delta-robot',
      component: TheDeltaRobot
    },
    {
      path: '/conveyor',
      component: TheConveyor
    },
    {
      path: '/camera',
      component: TheCamera
    },
    {
      path: '/about',
      name: 'about',
      // route level code-splitting
      // this generates a separate chunk (About.[hash].js) for this route
      // which is lazy-loaded when the route is visited.
      component: () => import('../views/AboutView.vue')
    }
  ]
})

export default router
