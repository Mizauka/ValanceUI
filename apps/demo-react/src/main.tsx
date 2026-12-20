import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@mizauka/valance-ui/tokens.css'
import '@mizauka/valance-ui/base.css'
import '@mizauka/valance-ui/workbench.css'
import '@mizauka/valance-ui/prose.css'
import '@mizauka/valance-ui/style.css'
import './styles/demo.css'
import { ValanceProvider, configureLocale, configureThemeMode } from '@mizauka/valance-ui/react'
import App from './App'

configureThemeMode({
  themeStorageKey: 'vl-demo-react-theme',
  accentStorageKey: 'vl-demo-react-accent',
  syncMetaThemeColor: true,
})

configureLocale({})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ValanceProvider>
      <App />
    </ValanceProvider>
  </StrictMode>,
)
