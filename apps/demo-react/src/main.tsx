import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@mizauka/valance-ui-react/tokens.css'
import '@mizauka/valance-ui-react/base.css'
import '@mizauka/valance-ui-react/workbench.css'
import '@mizauka/valance-ui-react/prose.css'
import '@mizauka/valance-ui-react/style.css'
import './styles/demo.css'
import { ValanceProvider, configureLocale, configureThemeMode } from '@mizauka/valance-ui-react'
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
