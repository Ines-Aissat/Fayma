import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import './i18n/phase2'
import { DataProvider, dataKeyFor } from './hooks/DataContext.jsx'
import { AuthProvider, useAuth } from './hooks/AuthContext.jsx'
import { AppProvider } from './hooks/AppContext.jsx'

// Data providers are re-created per user (key=...), so each merchant only sees their own data.
function Root() {
  const { user, isDemo } = useAuth()
  return (
    <DataProvider key={user?.email || 'anon'} storageKey={user ? dataKeyFor(user.email) : null} seedDemo={isDemo}>
      <AppProvider><App /></AppProvider>
    </DataProvider>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode><BrowserRouter><AuthProvider><Root /></AuthProvider></BrowserRouter></StrictMode>
)
