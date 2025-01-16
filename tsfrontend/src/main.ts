import '@/assets/main.css'
import 'primeicons/primeicons.css';
import { definePreset } from '@primevue/themes';
import { createApp } from 'vue'
import { createPinia } from 'pinia'

import PrimeVue from 'primevue/config';
import Aura from '@primevue/themes/aura';

import App from './App.vue'
import router from './router'
import ConfirmationService from 'primevue/confirmationservice';
import ToastService from 'primevue/toastservice';

const app = createApp(App)

app.use(createPinia())
app.use(router)

const ADRBlueTheme = definePreset(Aura, {
    semantic: {
        primary: {
            50: '{blue.50}',
            100: '{blue.100}',
            200: '{blue.200}',
            300: '{blue.300}',
            400: '{blue.400}',
            500: '{blue.500}',
            600: '{blue.600}',
            700: '{blue.700}',
            800: '{blue.800}',
            900: '{blue.900}',
            950: '{blue.950}'
        }
    }
});

app.use(PrimeVue, {
    // Default theme configuration
    theme: {
        preset: ADRBlueTheme,
        options: {
            prefix: 'p',
            darkModeSelector: '.app-dark-mode',
            cssLayer: false
        }
    }
 });
app.use(ConfirmationService);   
app.use(ToastService);


app.mount('#app')
