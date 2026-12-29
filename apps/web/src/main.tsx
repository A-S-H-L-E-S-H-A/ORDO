import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import './styles/global.css'
import './styles/layout.css'
import './styles/components.css'
import './styles/dashboard.css'
import './styles/about.css'
import App from './App.tsx'
import { ThemeProvider } from './theme/ThemeProvider'
import { queryClient } from './query/queryClient'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element #root was not found.')
}

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
)
