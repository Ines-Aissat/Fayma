import { createContext, useContext, useState } from 'react'
import { loginUser, registerUser, logoutUser } from '../services/api'

// Current merchant session: { name, email }, kept in state and in localStorage ('fayma-user').
const KEY = 'fayma-user'
const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

const read = () => {
  try {
    const u = JSON.parse(localStorage.getItem(KEY))
    return u?.email ? { name: u.name, email: u.email } : null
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
        await logoutUser()
      } finally {
        localStorage.removeItem(KEY)
        setUser(null)
      }
    },
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}