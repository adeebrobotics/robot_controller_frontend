import './style.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import axios from 'axios';

import PrimeVue from "primevue/config";
import Aura from '@primevue/themes/aura';
import 'primeicons/primeicons.css'

import ConfirmationService from 'primevue/confirmationservice';

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia())
app.use(router)
// For unstyle PrimeVue components, removed for now
// app.use(PrimeVue, { unstyled: true });
// use default style
import Ripple from 'primevue/ripple';
app.directive('ripple', Ripple);
app.use(PrimeVue, {
    theme: {
        preset: Aura
    },
    ripple: true
});

// For confirmation dialogs
app.use(ConfirmationService);
// Make axios available globally
app.config.globalProperties.$axios = axios;
app.mount('#app')
