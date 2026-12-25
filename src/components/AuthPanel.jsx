import { ArrowLeft, Check, Eye, EyeOff, KeyRound, Lock, LogIn, Mail, MailCheck, UserPlus, X } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { loadSupabase } from '../lib/supabase'
import BrandMark from './BrandMark'
import '../pages/account.css'

const LIVE_SITE_URL = 'https://poseandcons.cantay-351061.workers.dev'

function authRedirectUrl() {
  const configured = import.meta.env?.VITE_SITE_URL?.trim().replace(/\/+$/, '')
  if (configured) return configured + '/sign-in'
  if (typeof window !== 'undefined' && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(window.location.origin)) {
    return window.location.origin + '/sign-in'
  }
  return LIVE_SITE_URL + '/sign-in'
}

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

function friendlyAuthError(failure) {
  const raw = String(failure?.message ?? '').trim()
  if (/invalid login credentials/i.test(raw)) {
    return 'Email or password did not match. Check your details or reset your password.'
  }
  if (/email not confirmed/i.test(raw)) {
    return 'Confirm your email address first, then sign in.'
  }
  if (/user already registered/i.test(raw)) {
    return 'An account with that email already exists. Sign in instead.'
  }
  if (/rate limit|too many/i.test(raw)) {
    return 'Too many attempts. Wait a moment and try again.'
  }
  return raw || 'The account request failed. Check your connection and try again.'
}

const copy = {
  'sign-in': {
    title: 'Welcome back.',
    subtitle: 'Sign in to access and save strips in your private library.',
    submit: 'Sign in',
  },
  'sign-up': {
    title: 'Create your account.',
    subtitle: 'Keep your favorite photo strips private and reopen them anytime.',
    submit: 'Create account',
  },
  forgot: {
    title: 'Reset your password.',
    subtitle: 'Enter your email and we’ll send a reset link to your inbox.',
    submit: 'Send reset link',
  },
  recovery: {
    title: 'Choose a new password.',
    subtitle: 'Enter a new password to finish recovering your account.',
    submit: 'Update password',
  },
}

export default function AuthPanel({ initialMode = 'sign-in', modal = false, onClose, onAuthenticated, headingId }) {
  const { loading, recovery, clearRecovery, configured } = useAuth()
  const [mode, setMode] = useState(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState(() => (modal ? '' : readUrlAuthError()))
  const uid = useId()
  const activeMode = recovery ? 'recovery' : mode
  const isNewPassword = activeMode === 'sign-up' || activeMode === 'recovery'
  const meetsLength = password.length >= 8

  useEffect(() => {
    setMode(initialMode)
    setNotice('')
    setError(modal ? '' : readUrlAuthError())
    setPassword('')
    setShowPassword(false)
  }, [initialMode, modal])

  useEffect(() => {
    if (!modal && error && (window.location.search.includes('error') || window.location.hash.includes('error'))) {
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [error, modal])

  function switchMode(next) {
    setMode(next)
    setNotice('')
    setError('')
    setShowPassword(false)
  }

  async function submit(event) {
    event.preventDefault()
    const cleanEmail = email.trim()
    if (activeMode !== 'recovery' && !cleanEmail) {
      setError('Enter your email address to continue.')
      return
    }
    if (isNewPassword && password.length < 8) {
      setError('Choose a password with at least 8 characters.')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const supabase = await loadSupabase()
      if (!supabase) throw new Error('Sign-in is unavailable in this build.')
      if (activeMode === 'recovery') {
        const result = await supabase.auth.updateUser({ password })
        if (result.error) throw result.error
        clearRecovery()
        setPassword('')
        setMode('sign-in')
        setNotice('Password updated. You can continue using your account.')
        onAuthenticated?.()
      } else if (activeMode === 'forgot') {
        const result = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: authRedirectUrl(),
        })
        if (result.error) throw result.error
        setNotice('If an account exists for ' + cleanEmail + ', a password reset link is on the way.')
      } else if (activeMode === 'sign-up') {
        const result = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { emailRedirectTo: authRedirectUrl() },
        })
        if (result.error) throw result.error
        if (result.data.session) {
          onAuthenticated?.()
        } else {
          setNotice('Check ' + cleanEmail + ' for a confirmation link, then sign in.')
        }
      } else {
        const result = await supabase.auth.signInWithPassword({ email: cleanEmail, password })
        if (result.error) throw result.error
        onAuthenticated?.()
      }
    } catch (failure) {
      setError(friendlyAuthError(failure))
    } finally {
      setBusy(false)
    }
  }

  const Heading = modal ? 'h2' : 'h1'
  const current = copy[activeMode]
  const errorId = uid + '-error'
  const hintId = uid + '-hint'

  return <div className="auth-card">
    <div className="auth-card-hero">
      <div className="auth-card-top">
        <div className="auth-brand-pill">
          <BrandMark size={24} />
          <span>Pose &amp; Cons</span>
        </div>
        {modal && onClose && <button type="button" className="auth-close-button" aria-label="Close sign in dialog" onClick={onClose}>
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>}
      </div>
      <Heading id={headingId} className="auth-card-title">{current.title}</Heading>
      <p className="auth-card-subtitle">{current.subtitle}</p>
    </div>

    <div className="auth-card-body">
      {!configured ? <p role="status">Sign-in is unavailable in this build.</p> : <>
        {(activeMode === 'sign-in' || activeMode === 'sign-up') && (
          <div className="auth-segmented" role="group" aria-label="Account mode">
            <button type="button" aria-pressed={activeMode === 'sign-in'} disabled={busy} onClick={() => switchMode('sign-in')}>
              Sign in
            </button>
            <button type="button" aria-pressed={activeMode === 'sign-up'} disabled={busy} onClick={() => switchMode('sign-up')}>
              Create account
            </button>
          </div>
        )}

        {notice ? <div className="auth-notice-box" role="status">
          <span className="auth-notice-icon" aria-hidden="true"><MailCheck size={20} strokeWidth={1.85} /></span>
          <div>
            <p>{notice}</p>
            <button type="button" className="button button-outline auth-notice-action" onClick={() => switchMode('sign-in')}>
              <ArrowLeft size={15} strokeWidth={1.85} aria-hidden="true" /> Back to sign in
            </button>
          </div>
        </div> : <form className="auth-form" onSubmit={submit} noValidate>
          {activeMode !== 'recovery' && <div className="auth-field">
            <label htmlFor={uid + '-email'}>Email</label>
            <div className="auth-input-wrap">
              <Mail size={16} strokeWidth={1.85} className="auth-input-icon" aria-hidden="true" />
              <input id={uid + '-email'} name="email" type="email" value={email}
                onChange={event => setEmail(event.target.value)}
                placeholder="you@example.com" autoComplete="email" spellCheck={false}
                aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} required />
            </div>
          </div>}

          {activeMode !== 'forgot' && <div className="auth-field">
            <div className="auth-field-header">
              <label htmlFor={uid + '-password'}>{activeMode === 'recovery' ? 'New password' : 'Password'}</label>
              {activeMode === 'sign-in' && <button type="button" className="auth-forgot-link" disabled={busy}
                onClick={() => switchMode('forgot')}>Forgot password?</button>}
            </div>
            <div className="auth-input-wrap">
              <Lock size={16} strokeWidth={1.85} className="auth-input-icon" aria-hidden="true" />
              <input id={uid + '-password'} name="password" type={showPassword ? 'text' : 'password'} value={password}
                onChange={event => setPassword(event.target.value)}
                placeholder={isNewPassword ? 'At least 8 characters' : 'Enter your password'}
                minLength={isNewPassword ? 8 : undefined}
                autoComplete={activeMode === 'sign-in' ? 'current-password' : 'new-password'}
                aria-invalid={Boolean(error)}
                aria-describedby={[isNewPassword ? hintId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined}
                required />
              <button type="button" className="auth-eye-button" aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>
                {showPassword ? <EyeOff size={16} strokeWidth={1.85} aria-hidden="true" /> : <Eye size={16} strokeWidth={1.85} aria-hidden="true" />}
              </button>
            </div>
            {isNewPassword && <p className={'auth-password-rule' + (meetsLength ? ' is-met' : '')} id={hintId}>
              <Check size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Use at least 8 characters</span>
            </p>}
          </div>}

          <p id={errorId} className="auth-error-banner" role="alert" hidden={!error}>{error}</p>

          <button className="button button-primary auth-submit" disabled={busy || loading}>
            {activeMode === 'sign-in' && <LogIn size={16} strokeWidth={1.85} aria-hidden="true" />}
            {activeMode === 'sign-up' && <UserPlus size={16} strokeWidth={1.85} aria-hidden="true" />}
            {(activeMode === 'forgot' || activeMode === 'recovery') && <KeyRound size={16} strokeWidth={1.85} aria-hidden="true" />}
            {busy ? 'Working…' : current.submit}
          </button>

          {activeMode === 'forgot' && <button type="button" className="button button-outline auth-back-button" disabled={busy}
            onClick={() => switchMode('sign-in')}>
            <ArrowLeft size={15} strokeWidth={1.85} aria-hidden="true" /> Back to sign in
          </button>}
        </form>}
      </>}
    </div>
  </div>
}
