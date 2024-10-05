<script setup>
import ExpoInvite from './ExpoInvite.vue'
import Nav from './Nav.vue'
import { ref } from 'vue';
import Menubar from 'primevue/menubar';

const items = ref([
    { label: 'Home', to: '/' },
    { label: 'Solutions', to: '/solutions' },
    { label: 'Team', to: '/team' },
    { label: 'Contact', to: '/contact' }
]);

</script>
<template>
  <div>
    <ExpoInvite />
    <header class="p-4">
      <div class="w-full max-w-7xl mx-auto">
        <div class="flex justify-between gap-8 items-center">
          <div>
            <a href="/" class="font-bold text-4xl">
              <img src="@/assets/logo.png" alt="Adeeb Robotics" width="250" />
            </a>
          </div>
          <Nav />
        </div>
      </div>
    </header>
  </div>
</template>

<style scoped>
header {
  line-height: 1.5;
  max-height: 100vh;
}


/* .item {
  margin-top: 2rem;
  display: flex;
  position: relative;
}

.details {
  flex: 1;
  margin-left: 1rem;
}

i {
  display: flex;
  place-items: center;
  place-content: center;
  width: 32px;
  height: 32px;
  color: var(--color-text);
}

h3 {
  font-size: 1.2rem;
  font-weight: 500;
  margin-bottom: 0.4rem;
  color: var(--color-heading);
}

@media (min-width: 1024px) {
  .item {
    margin-top: 0;
    padding: 0.4rem 0 1rem calc(var(--section-gap) / 2);
  }

  i {
    top: calc(50% - 25px);
    left: -26px;
    position: absolute;
    border: 1px solid var(--color-border);
    background: var(--color-background);
    border-radius: 8px;
    width: 50px;
    height: 50px;
  }

  .item:before {
    content: ' ';
    border-left: 1px solid var(--color-border);
    position: absolute;
    left: 0;
    bottom: calc(50% + 25px);
    height: calc(50% - 25px);
  }

  .item:after {
    content: ' ';
    border-left: 1px solid var(--color-border);
    position: absolute;
    left: 0;
    top: calc(50% + 25px);
    height: calc(50% - 25px);
  }

  .item:first-of-type:before {
    display: none;
  }

  .item:last-of-type:after {
    display: none;
  }
} */
</style>
