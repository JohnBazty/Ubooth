import { ArrowLeft } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import AuthPanel from '../components/AuthPanel'
import './account.css'

export default function SignInPage() {
  const { user, recovery } = useAuth()
  const { state } = useLocation()
  const destination = state?.returnTo === '/result' ? '/result' : '/saved'

  if (user && !recovery) return <Navigate to={destination} replace />

  return <main className="wrap flow-page auth-page-shell" id="main">
    <AuthPanel />
    <Link className="text-link auth-page-back" to={destination === '/result' ? '/result' : '/'}>
      <ArrowLeft size={16} strokeWidth={1.85} aria-hidden="true" />
      {destination === '/result' ? 'Back to your strip' : 'Back to home'}
    </Link>
  </main>
}
