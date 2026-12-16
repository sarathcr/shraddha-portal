import './assets/main.css'

import { createPinia } from 'pinia'
import { createApp } from 'vue'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { PrimeVue } from '@primevue/core'
import App from './App.vue'
import router from '@/core/router'
import { myPreset } from './theme-preset'
import { primeVuePassThrough } from '@/shared/config/primeVuePassThrough'
import { setupPermissionTabSync } from '@/core/permissions/permissionTabSync'
import { reloadPermissionsOnStartup } from '@/core/permissions/permissionBootstrap'

import ToastService from 'primevue/toastservice'
import ConfirmationService from 'primevue/confirmationservice'
import Tooltip from 'primevue/tooltip'
const app = createApp(App)
app.use(PrimeVue, {
  pt: primeVuePassThrough,
  theme: {
    preset: myPreset,
    options: {
      darkModeSelector: 'app-dark',
    },
  },
})

const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)
if (import.meta.env.DEV) {
  ;(window as unknown as { pinia: typeof pinia }).pinia = pinia
}
app.directive('tooltip', Tooltip)
app.use(pinia)
setupPermissionTabSync()

// Fresh grants before the first route guard runs and the sidebar renders
void reloadPermissionsOnStartup().finally(() => {
  app.use(router)
  app.use(ToastService)
  app.use(ConfirmationService)
  app.mount('#app')
})
