import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Camera, Trash2 } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useSession } from '../context/PhotoBoothContext'
import { layoutById } from '../data/layouts'
import { deletePhotoSession, listPhotoSessions, readPhotoSession } from '../lib/savedSessions'
import { loadSupabase } from '../lib/supabase'
import './account.css'

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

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
  const [deleting, setDeleting] = useState(null)
  const [confirmRow, setConfirmRow] = useState(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const active = useRef(false)
  const fetchController = useRef(null)
  const confirmDialog = useRef(null)

  async function loadPage(offset) {
    fetchController.current?.abort()
    const controller = new AbortController()
    fetchController.current = controller
    setLoading(true)
    setError('')
    try {
      const result = await listPhotoSessions(user.id, offset, controller.signal)
      if (controller.signal.aborted) return
      setRows(previous => offset ? [...previous, ...result.rows] : result.rows)
      setHasMore(result.hasMore)
    } catch {
      if (!controller.signal.aborted) setError('Your saved strips could not be loaded. Check your connection and try again.')
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    active.current = true
    loadPage(0)
    return () => {
      active.current = false
      fetchController.current?.abort()
    }
  }, [user.id])

  useEffect(() => {
    const dialog = confirmDialog.current
    if (!dialog) return
    if (confirmRow && !dialog.open) dialog.showModal()
    if (!confirmRow && dialog.open) dialog.close()
  }, [confirmRow])

  async function open(row) {
    setOpening(row.id)
    setError('')
    setStatus('')
    try {
      const saved = await readPhotoSession(user.id, row)
      const supabase = await loadSupabase()
      const { data, error: sessionError } = await supabase.auth.getSession()
      if (!active.current || sessionError || data.session?.user.id !== user.id) return
      loadSaved(saved)
      navigate('/editor')
    } catch (failure) {
      setError(failure.message || 'This saved strip could not be opened. Try again.')
    } finally {
      setOpening(null)
    }
  }

  async function confirmDelete() {
    if (!confirmRow) return
    const target = confirmRow
    setConfirmRow(null)
    setDeleting(target.id)
    setError('')
    setStatus('')
    try {
      await deletePhotoSession(user.id, target)
      if (!active.current) return
      setRows(previous => previous.filter(item => item.id !== target.id))
      setStatus('Deleted "' + stripTitle(target) + '".')
    } catch (failure) {
      if (active.current) setError(failure.message || 'This strip could not be deleted. Try again.')
    } finally {
      if (active.current) setDeleting(null)
    }
  }

  async function signOut() {
    setSigningOut(true)
    setError('')
    try {
      const supabase = await loadSupabase()
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
      if (signOutError) throw signOutError
    } catch {
      setError('Sign-out failed. Try again.')
    } finally {
      setSigningOut(false)
    }
  }

  const busy = Boolean(opening) || Boolean(deleting) || signingOut

  return <>
    <div className="library-account">
      <span>{user.email}</span>
      <button type="button" className="button button-outline" disabled={busy} onClick={signOut}>{signingOut ? 'Signing out…' : 'Sign out'}</button>
    </div>
    <p className="error" role="alert" hidden={!error}>{error}</p>
    <p className="account-status" role="status" hidden={!status}>{status}</p>
    {!rows.length && !loading && !error && <div className="panel library-empty">
      <p>No saved strips yet. Finish a photo strip and choose Save strip to keep it here.</p>
      <Link className="button button-primary" to="/layouts"><Camera size={17} aria-hidden="true" /> Open photobooth</Link>
    </div>}
    {rows.length > 0 && <ul className="library-list">
      {rows.map(row => {
        const title = stripTitle(row)
        return <li key={row.id} className="panel library-row">
          <div>
            <h2>{title}</h2>
            <p>{layoutById(row.layout_key)?.name ?? 'Saved strip'} · <time dateTime={row.created_at}>{dateFormatter.format(new Date(row.created_at))}</time></p>
          </div>
          <div className="library-row-actions">
            <button type="button" className="button button-outline" aria-label={'Open strip: ' + title}
              disabled={busy} onClick={() => open(row)}>
              {opening === row.id ? 'Opening…' : 'Open strip'} <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button type="button" className="button button-danger-outline" aria-label={'Delete strip: ' + title}
              disabled={busy} onClick={() => setConfirmRow(row)}>
              <Trash2 size={16} aria-hidden="true" /> {deleting === row.id ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </li>
      })}
    </ul>}
    <p role="status" hidden={!loading}>Loading saved strips…</p>
    {!loading && (hasMore || (!rows.length && error)) &&
      <button type="button" className="button button-outline" onClick={() => loadPage(rows.length)}>{error ? 'Retry' : 'Load more'}</button>}

    <dialog ref={confirmDialog} className="confirm-dialog" aria-labelledby="delete-strip-title"
      onCancel={event => { event.preventDefault(); setConfirmRow(null) }}>
      {confirmRow && <>
        <h2 id="delete-strip-title">Delete “{stripTitle(confirmRow)}”?</h2>
        <p>This permanently deletes the saved strip and its uploaded photos from your private library. This cannot be undone.</p>
        <div className="actions confirm-dialog-actions">
          <button type="button" className="button button-outline" onClick={() => setConfirmRow(null)}>Cancel</button>
          <button type="button" className="button button-danger" onClick={confirmDelete}>
            <Trash2 size={16} aria-hidden="true" /> Delete strip
          </button>
        </div>
      </>}
    </dialog>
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
