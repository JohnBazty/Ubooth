import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { hasStoredAuthSession, loadSupabase, supabaseConfigured } from '../lib/supabase'

const AuthContext = createContext(null)
const authRoutes = new Set(['/sign-in', '/saved', '/result'])

export function AuthProvider({ children }) {
  const { pathname } = useLocation()
  const [modal, setModal] = useState({ open: false, mode: 'sign-in' })
  const needsAuth = supabaseConfigured && (modal.open || hasStoredAuthSession() || authRoutes.has(pathname))
  const [auth, setAuth] = useState(() => ({ user: null, loading: needsAuth, recovery: false }))
  const initialized = useRef(false)

  useEffect(() => {
    if (!needsAuth || initialized.current) return
    initialized.current = true
    let active = true
    let subscription = null
    setAuth(previous => (previous.user ? previous : { ...previous, loading: true }))

    loadSupabase()
      .then(client => {
        if (!active || !client) {
          if (active) setAuth({ user: null, loading: false, recovery: false })
          return
        }
        const listener = client.auth.onAuthStateChange((event, session) => {
          if (!active) return
          setAuth(previous => ({
            user: session?.user ?? null,
            loading: false,
            recovery: event === 'PASSWORD_RECOVERY' ? true : event === 'SIGNED_OUT' ? false : previous.recovery,
          }))
        })
        subscription = listener.data.subscription
      })
      .catch(() => {
        if (active) setAuth({ user: null, loading: false, recovery: false })
      })

    return () => {
      active = false
      subscription?.unsubscribe()
      initialized.current = false
    }
  }, [needsAuth])

  const clearRecovery = useCallback(() => {
    setAuth(previous => ({ ...previous, recovery: false }))
  }, [])

  const openAuthModal = useCallback((mode = 'sign-in') => {
    setModal({ open: true, mode })
  }, [])

  const closeAuthModal = useCallback(() => {
    setModal(previous => ({ ...previous, open: false }))
  }, [])

  return <AuthContext.Provider value={{
    ...auth,
    clearRecovery,
    configured: supabaseConfigured,
    authModalOpen: modal.open,
    authModalMode: modal.mode,
    openAuthModal,
    closeAuthModal,
  }}>
    {children}
  </AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
