import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { loadSupabase } from '../lib/supabase'
import './account.css'

function readUrlAuthError() {
  if (typeof window === 'undefined') return ''
  const search = new URLSearchParams(window.location.search)
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const description = search.get('error_description') || hash.get('error_description')
  const code = search.get('error') || hash.get('error')
  if (!description && !code) return ''
  const base = (description || 'The sign-in link is invalid or has expired').replace(/\+/g, ' ').trim().replace(/\.+$/, '')
  return base + '. Request a new link or sign in below.'
}

export default function SignInPage() {
  const { user, loading, recovery, clearRecovery, configured } = useAuth()
  const { state } = useLocation()
  const [mode, setMode] = useState('sign-in')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(() => readUrlAuthError())
  const destination = state?.returnTo === '/result' ? '/result' : '/saved'
  const activeMode = recovery ? 'recovery' : mode

  useEffect(() => {
    if (error && (window.location.search.includes('error') || window.location.hash.includes('error'))) {
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [error])

  if (user && !recovery) return <Navigate to={destination} replace />

  async function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const email = String(fields.get('email') ?? '').trim()
    const password = String(fields.get('password') ?? '')
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const supabase = await loadSupabase()
      if (!supabase) throw new Error('Sign-in is unavailable in this build.')
      if (activeMode === 'recovery') {
        const result = await supabase.auth.updateUser({ password })
        if (result.error) throw result.error
        clearRecovery()
        setMode('sign-in')
        setMessage('Password updated.')
      } else if (activeMode === 'forgot') {
        const result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + '/sign-in',
        })
        if (result.error) throw result.error
        setMessage('If an account exists for that email, a password reset link is on the way.')
      } else if (activeMode === 'sign-up') {
        const result = await supabase.auth.signUp({
          email, password, options: { emailRedirectTo: window.location.origin + '/sign-in' },
        })
        if (result.error) throw result.error
        if (!result.data.session) setMessage('Check your email for a confirmation link, then sign in.')
      } else {
        const result = await supabase.auth.signInWithPassword({ email, password })
        if (result.error) throw result.error
      }
    } catch (failure) {
      setError(failure.message || 'The account request failed. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  function switchMode(next) {
    setMode(next)
    setMessage('')
    setError('')
  }

  const headings = {
    'sign-in': 'Sign in.',
    'sign-up': 'Create an account.',
    forgot: 'Reset your password.',
    recovery: 'Choose a new password.',
  }
  const subtitles = {
    'sign-in': 'Keep your photo strips in a private library.',
    'sign-up': 'Create a private library for your photo strips.',
    forgot: 'Enter your email and we’ll send a reset link.',
    recovery: 'Enter a new password to finish signing in.',
  }
  const submitLabel = {
    'sign-in': 'Sign in',
    'sign-up': 'Create account',
    forgot: 'Send reset link',
    recovery: 'Update password',
  }

  return <main className="wrap flow-page account-page" id="main">
    <header className="page-heading">
      <h1>{headings[activeMode]}</h1>
      <p>{subtitles[activeMode]}</p>
    </header>
    {!configured ? <p role="status">Sign-in is unavailable in this build.</p> : <form className="panel account-form" onSubmit={submit}>
      {activeMode !== 'recovery' && <label className="field">Email
        <input name="email" type="email" autoComplete="email" spellCheck={false}
          aria-invalid={Boolean(error)} aria-describedby={error ? 'account-error' : undefined} required />
      </label>}
      {activeMode !== 'forgot' && <label className="field">
        {activeMode === 'recovery' ? 'New password' : 'Password'}
        <input name="password" type="password" minLength={activeMode === 'sign-in' ? undefined : 8}
          autoComplete={activeMode === 'sign-in' ? 'current-password' : 'new-password'}
          aria-invalid={Boolean(error)}
          aria-describedby={[activeMode !== 'sign-in' ? 'password-hint' : '', error ? 'account-error' : ''].filter(Boolean).join(' ') || undefined}
          required />
        {activeMode !== 'sign-in' && <span className="field-hint" id="password-hint">Use at least 8 characters.</span>}
      </label>}
      <p id="account-error" className="error" role="alert" hidden={!error}>{error}</p>
      <p className="account-status" role="status" hidden={!message}>{message}</p>
      <div className="account-actions">
        <button className="button button-primary" disabled={busy || loading}>{busy ? 'Working…' : submitLabel[activeMode]}</button>
        {activeMode === 'sign-in' && <>
          <button type="button" className="button button-outline" disabled={busy} onClick={() => switchMode('sign-up')}>Create an account</button>
          <button type="button" className="text-link account-inline-action" disabled={busy} onClick={() => switchMode('forgot')}>Forgot password?</button>
        </>}
        {(activeMode === 'sign-up' || activeMode === 'forgot') &&
          <button type="button" className="button button-outline" disabled={busy} onClick={() => switchMode('sign-in')}>Back to sign in</button>}
      </div>
    </form>}
    <Link className="text-link" to={destination === '/result' ? '/result' : '/'}>{destination === '/result' ? 'Back to your strip' : 'Back to the booth'}</Link>
  </main>
}
