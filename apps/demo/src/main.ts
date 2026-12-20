import { createApp } from 'vue'
import '@mizauka/valance-ui/tokens.css'
import '@mizauka/valance-ui/base.css'
import '@mizauka/valance-ui/workbench.css'
import '@mizauka/valance-ui/prose.css'
import '@mizauka/valance-ui/style.css'
import ValanceUI, { configureLocale, configureThemeMode } from '@mizauka/valance-ui/vue'
import App from './App.vue'

configureThemeMode({
  themeStorageKey: 'vl-demo-theme',
  accentStorageKey: 'vl-demo-accent',
  syncMetaThemeColor: true,
})

configureLocale({})

createApp(App).use(ValanceUI).mount('#app')
