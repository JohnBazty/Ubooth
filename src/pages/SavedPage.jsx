import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Camera } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useSession } from '../context/PhotoBoothContext'
import { layoutById } from '../data/layouts'
import { listPhotoSessions, readPhotoSession } from '../lib/savedSessions'
import { supabase } from '../lib/supabase'
import './account.css'

function stripTitle(row) {
  const title = row.editor_state?.text?.title
  return (typeof title === 'string' && title.trim()) || layoutById(row.layout_key)?.name || 'Photo strip'
}

function SessionLibrary({ user }) {
  const { loadSaved } = useSession()
  const navigate = useNavigate()
  const [rows, setRows] = useState([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [opening, setOpening] = useState(null)
  const [error, setError] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const active = useRef(false)

  async function loadPage(offset, signal) {
    setLoading(true)
    setError('')
    try {
      const result = await listPhotoSessions(user.id, offset, signal)
      if (signal?.aborted) return
      setRows(previous => offset ? [...previous, ...result.rows] : result.rows)
      setHasMore(result.hasMore)
    } catch {
      if (!signal?.aborted) setError('Your saved strips could not be loaded. Try again.')
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    active.current = true
    const controller = new AbortController()
    loadPage(0, controller.signal)
    return () => {
      active.current = false
      controller.abort()
    }
  }, [user.id])

  async function open(row) {
    setOpening(row.id)
    setError('')
    try {
      const saved = await readPhotoSession(user.id, row)
      const { data, error } = await supabase.auth.getSession()
      if (!active.current || error || data.session?.user.id !== user.id) return
      loadSaved(saved)
      navigate('/editor')
    } catch (failure) {
      setError(failure.message || 'This saved strip could not be opened.')
    } finally {
      setOpening(null)
    }
  }

  async function signOut() {
    setSigningOut(true)
    setError('')
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) throw error
    } catch {
      setError('Sign-out failed. Try again.')
    } finally {
      setSigningOut(false)
    }
  }

  return <>
    <div className="library-account">
      <span>{user.email}</span>
      <button className="button button-outline" disabled={signingOut || Boolean(opening)} onClick={signOut}>{signingOut ? 'Signing out…' : 'Sign out'}</button>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    {!rows.length && !loading && !error && <div className="panel library-empty">
      <p>No saved strips yet.</p><Link className="button button-primary" to="/layouts"><Camera size={17} /> Open photobooth</Link>
    </div>}
    {rows.length > 0 && <ul className="library-list">
      {rows.map(row => <li key={row.id} className="panel library-row">
        <div><h2>{stripTitle(row)}</h2>
          <p>{layoutById(row.layout_key)?.name ?? 'Saved strip'} · <time dateTime={row.created_at}>{new Date(row.created_at).toLocaleDateString()}</time></p></div>
        <button className="button button-outline" aria-label={'Open strip: ' + stripTitle(row)}
          disabled={Boolean(opening) || signingOut} onClick={() => open(row)}>
          {opening === row.id ? 'Opening…' : 'Open strip'} <ArrowRight size={16} aria-hidden="true" /></button>
      </li>)}
    </ul>}
    {loading && <p role="status">Loading saved strips…</p>}
    {!loading && (hasMore || (!rows.length && error)) &&
      <button className="button button-outline" onClick={() => loadPage(rows.length)}>{error ? 'Retry' : 'Load more'}</button>}
  </>
}

export default function SavedPage() {
  const { user, loading } = useAuth()
  if (!loading && !user) return <Navigate to="/sign-in" replace />

  return <main className="wrap flow-page account-page" id="main">
    <header className="page-heading"><h1>Saved strips.</h1><p>Reopen a photo strip to edit, download, or print it again.</p></header>
    {loading ? <p role="status">Loading your account…</p> : <SessionLibrary user={user} key={user.id} />}
  </main>
}
