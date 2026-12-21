import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import App from './App'
import { ToastProvider } from './components/Toast'
import { StoreProvider } from './store'
import './styles.css'

// A Claude artifact can't use page addresses, so that build keeps the route in memory.
const Router = import.meta.env.VITE_ARTIFACT ? MemoryRouter : BrowserRouter

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router>
      <StoreProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </StoreProvider>
    </Router>
  </StrictMode>,
)
