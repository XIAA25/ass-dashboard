import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { queryClient } from './api/queryClient'
import { App } from './App'
import { applyBranding, rememberedBranding } from './theme/branding'
import { applyTheme, storedThemePreference } from './theme/theme'
import './index.css'

// The branding last seen on this device, applied before the first render: the arcade's colours show at once
// instead of flashing the defaults while the backend answers. BrandingSync then applies the current one.
applyBranding(rememberedBranding())
applyTheme(storedThemePreference())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
