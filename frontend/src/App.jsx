import { Routes, Route } from 'react-router-dom'
import MainLayout from './components/layout/MainLayout'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import FutureEvents from './pages/FutureEvents'
import Accounts from './pages/Accounts'
import Forecast from './pages/Forecast'

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="transactions" element={<Transactions />} />
        <Route path="accounts" element={<Accounts />} />
        <Route path="future-events" element={<FutureEvents />} />
        <Route path="forecasts" element={<Forecast />} />
      </Route>
    </Routes>
  )
}
