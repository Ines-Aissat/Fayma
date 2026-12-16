import { createContext, useContext, useState } from 'react'
import { getToken, loginUser, registerUser, logoutUser } from '../services/api'
import { flushPendingData } from './DataContext'

// Current merchant session: { name, email }, kept in state and in localStorage ('fayma-user').
const KEY = 'fayma-user'
const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

const read = () => {
  try {
    const u = JSON.parse(localStorage.getItem(KEY))
    // A session without a token (e.g. left over from before real accounts) is not a session.
    return u?.email && getToken() ? { name: u.name, email: u.email } : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(read)
  const start = (u) => {
    localStorage.setItem(KEY, JSON.stringify(u))
    setUser(u)
  }
  const value = {
    user,
    login: async (creds) => start(await loginUser(creds)),
    register: async (info) => start(await registerUser(info)),
    logout: async () => {
      try {
        await flushPendingData().catch(() => false) // push unsaved changes before the token is dropped
        await logoutUser()
      } finally {
        localStorage.removeItem(KEY)
        setUser(null)
      }
    },
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}