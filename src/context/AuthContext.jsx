import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({ user: null, loading: Boolean(supabase) })

  useEffect(() => {
    if (!supabase) return
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuth({ user: session?.user ?? null, loading: false })
    })
    return () => subscription.unsubscribe()
  }, [])

  return <AuthContext.Provider value={{ ...auth, configured: Boolean(supabase) }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
