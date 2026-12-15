import { Routes, Route, Navigate } from 'react-router-dom'
import './i18n/phase3'
import MainLayout from './components/layout/MainLayout'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import FutureEvents from './pages/FutureEvents'
import Forecast from './pages/Forecast'
import Chatbot from './pages/Chatbot'
import Auth from './pages/Auth'
import { useAuth } from './hooks/AuthContext'

// Private area: without a session, the visitor is sent to the login screen.
function RequireAuth() {
  const { user } = useAuth()
  return user ? <MainLayout /> : <Navigate to="/login" replace />
}

export default function App() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Auth />} />
      <Route element={<RequireAuth />}>
        <Route index element={<Dashboard />} />
        <Route path="transactions" element={<Transactions />} />
        <Route path="future-events" element={<FutureEvents />} />
        <Route path="forecasts" element={<Forecast />} />
        <Route path="chatbot" element={<Chatbot />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}