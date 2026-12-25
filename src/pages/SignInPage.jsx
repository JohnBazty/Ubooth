import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import './account.css'

export default function SignInPage() {
  const { user, loading, configured } = useAuth()
  const { state } = useLocation()
  const [signUp, setSignUp] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const destination = state?.returnTo === '/result' ? '/result' : '/saved'

  if (user) return <Navigate to={destination} replace />

  async function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const credentials = { email: String(fields.get('email')).trim(), password: String(fields.get('password')) }
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const result = signUp
        ? await supabase.auth.signUp({ ...credentials, options: { emailRedirectTo: window.location.origin + '/sign-in' } })
        : await supabase.auth.signInWithPassword(credentials)
      if (result.error) throw result.error
      if (signUp && !result.data.session) setMessage('Check your email for a confirmation link, then sign in.')
    } catch (failure) {
      setError(failure.message || 'The account request failed. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="wrap flow-page account-page" id="main">
    <header className="page-heading"><h1>{signUp ? 'Create an account.' : 'Sign in.'}</h1>
      <p>Keep your photo strips in a private library.</p></header>
    {!configured ? <p role="status">Sign-in is unavailable in this build.</p> : <form className="panel account-form" onSubmit={submit}>
      <label className="field">Email<input name="email" type="email" autoComplete="email" required /></label>
      <label className="field">Password<input name="password" type="password" minLength={signUp ? 8 : undefined}
        autoComplete={signUp ? 'new-password' : 'current-password'} required /></label>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <button className="button button-primary" disabled={busy || loading}>{busy ? 'Please wait…' : signUp ? 'Create account' : 'Sign in'}</button>
      <button type="button" className="button button-outline" disabled={busy} onClick={() => {
        setSignUp(value => !value)
        setMessage('')
        setError('')
      }}>{signUp ? 'Back to sign in' : 'Create an account'}</button>
    </form>}
    <Link className="text-link" to={destination === '/result' ? '/result' : '/'}>{destination === '/result' ? 'Back to your strip' : 'Back to the booth'}</Link>
  </main>
}
