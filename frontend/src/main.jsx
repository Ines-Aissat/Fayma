import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import './i18n/phase2'
import { DataProvider } from './hooks/DataContext.jsx'
import { AppProvider } from './hooks/AppContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode><BrowserRouter><DataProvider><AppProvider><App /></AppProvider></DataProvider></BrowserRouter></StrictMode>
)
