import { RequiplyProvider } from '@requiply/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { SkiApp } from './SkiApp'
import './styles.css'

// The English Requiply demo booking page on production. Point these at your own:
// VITE_REQUIPLY_ORG, and VITE_REQUIPLY_API_URL / VITE_REQUIPLY_PORTAL_URL for a local Requiply.
const env = import.meta.env

// The ski demo is a Ukrainian site, so the widgets speak Ukrainian too.
if (env.VITE_REQUIPLY_DEMO === 'ski') document.documentElement.lang = 'uk'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RequiplyProvider
      org={env.VITE_REQUIPLY_ORG || 'stalford-studio-en'}
      apiUrl={env.VITE_REQUIPLY_API_URL}
      portalUrl={env.VITE_REQUIPLY_PORTAL_URL}
    >
      {env.VITE_REQUIPLY_DEMO === 'ski' ? <SkiApp /> : <App />}
    </RequiplyProvider>
  </StrictMode>,
)
