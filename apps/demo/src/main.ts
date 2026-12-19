import { createApp } from 'vue'
import '@mizauka/valance-ui-vue/tokens.css'
import '@mizauka/valance-ui-vue/base.css'
import '@mizauka/valance-ui-vue/workbench.css'
import '@mizauka/valance-ui-vue/prose.css'
import '@mizauka/valance-ui-vue/style.css'
import ValanceUI, { configureLocale, configureThemeMode } from '@mizauka/valance-ui-vue'
import App from './App.vue'

configureThemeMode({
  themeStorageKey: 'vl-demo-theme',
  accentStorageKey: 'vl-demo-accent',
  syncMetaThemeColor: true,
})

configureLocale({})

createApp(App).use(ValanceUI).mount('#app')
