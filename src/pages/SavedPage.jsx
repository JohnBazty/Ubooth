import { useEffect, useRef, useState } from 'react'
import { Aperture, ArrowRight, Camera, Download, LogOut, PenLine, Plus, Trash2 } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useSession } from '../context/PhotoBoothContext'
import { frameById } from '../data/frames'
import { layoutById, samples } from '../data/layouts'
import { deletePhotoSession, listPhotoSessions, readPhotoSession } from '../lib/savedSessions'
import { loadSupabase } from '../lib/supabase'
import PhotoStrip from '../components/PhotoStrip'
import UploadButton from '../components/UploadButton'
import { encodeStrip, renderStrip } from '../utils/renderStrip'
import './account.css'

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

function stripTitle(row) {
  const title = row.editor_state?.text?.title
  return (typeof title === 'string' && title.trim()) || layoutById(row.layout_key)?.name || 'Photo strip'
}

function StripPlaceholder({ row }) {
  const layout = layoutById(row.layout_key) ?? layoutById('four')
  const frame = frameById(row.editor_state?.frameId)
  const bg = row.editor_state?.colors?.background || frame.background
  return <div className={'gallery-mini-strip pattern-' + frame.pattern}
    style={{ '--frame': bg, '--frame-accent': frame.accent, '--columns': layout.columns, '--shot-ratio': layout.ratio }}>
    <div className="gallery-mini-grid">
      {Array.from({ length: layout.count }, (_, i) => <span key={i} />)}
    </div>
  </div>
}

function GalleryCard({ userId, row, busy, opening, downloading, deleting, onEdit, onDelete, onDownload }) {
  const [preview, setPreview] = useState(null)
  const stripBoxRef = useRef(null)
  const layout = layoutById(row.layout_key) ?? layoutById('four')
  const frame = frameById(row.editor_state?.frameId)
  const title = stripTitle(row)

  useEffect(() => {
    let active = true
    let urls = []
    readPhotoSession(userId, row)
      .then(saved => {
        if (!active) return
        const shots = saved.photos.map(({ blob, ...settings }) => {
          const src = URL.createObjectURL(blob)
          urls.push(src)
          return { ...settings, src }
        })
        setPreview({ ...saved, shots })
      })
      .catch(() => {
        // Placeholder stays visible if a single thumbnail fails to load.
      })
    return () => {
      active = false
      urls.forEach(url => URL.revokeObjectURL(url))
    }
  }, [userId, row.id])

  const stripProps = preview ? { ...preview, layout } : null

  return <li className="gallery-card">
    <div className="gallery-stage" ref={stripBoxRef}>
      {stripProps
        ? <div className={'gallery-strip-wrap layout-' + layout.id}>
            <PhotoStrip {...stripProps} imageLoading="lazy" />
          </div>
        : <div className="gallery-loading-wrap" aria-hidden="true">
            <StripPlaceholder row={row} />
          </div>}
    </div>
    <div className="gallery-card-body">
      <div className="gallery-card-meta">
        <h2>{title}</h2>
        <p>{layout.name} · {frame.name}</p>
        <time dateTime={row.created_at}>{dateFormatter.format(new Date(row.created_at))}</time>
      </div>
      <div className="gallery-card-actions">
        <button type="button" className="button button-primary gallery-download-btn"
          aria-label={'Download strip: ' + title}
          disabled={busy || !stripProps}
          onClick={() => onDownload(row, stripBoxRef.current?.querySelector('.strip'))}>
          <Download size={15} strokeWidth={2} aria-hidden="true" />
          {downloading ? 'Saving…' : 'Download'}
        </button>
        <button type="button" className="button button-outline gallery-icon-btn"
          aria-label={'Edit strip: ' + title} title="Edit strip"
          disabled={busy} onClick={() => onEdit(row)}>
          <PenLine size={15} strokeWidth={1.85} aria-hidden="true" />
          <span>{opening ? 'Opening…' : 'Edit'}</span>
        </button>
        <button type="button" className="button button-danger-outline gallery-delete-btn"
          aria-label={'Delete strip: ' + title} title="Delete strip"
          disabled={busy} onClick={() => onDelete(row)}>
          <Trash2 size={15} strokeWidth={1.85} aria-hidden="true" />
        </button>
      </div>
    </div>
  </li>
}

function SessionLibrary({ user }) {
  const { loadSaved, reset } = useSession()
  const navigate = useNavigate()
  const [rows, setRows] = useState([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [opening, setOpening] = useState(null)
  const [downloading, setDownloading] = useState(null)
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

  async function download(row, stripElement) {
    if (!stripElement) {
      setError('This strip preview is still loading. Try again in a moment.')
      return
    }
    setDownloading(row.id)
    setError('')
    setStatus('')
    try {
      const frameId = frameById(row.editor_state?.frameId).id
      const canvas = await renderStrip(stripElement, frameId)
      const blob = await encodeStrip(canvas, 'image/png')
      canvas.width = canvas.height = 1
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const safeName = stripTitle(row).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || row.layout_key
      link.href = url
      link.download = 'pose-and-cons-' + safeName + '.png'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setStatus('Downloaded "' + stripTitle(row) + '".')
    } catch {
      setError('This strip could not be downloaded. Open it in the editor and try again.')
    } finally {
      if (active.current) setDownloading(null)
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

  const busy = Boolean(opening) || Boolean(downloading) || Boolean(deleting) || signingOut
  const initial = (user.email?.[0] ?? 'U').toUpperCase()
  const countLabel = loading && !rows.length
    ? null
    : rows.length === 1 ? '1 strip' : rows.length + (hasMore ? '+' : '') + ' strips'

  return <>
    <header className="library-header">
      <div className="library-header-copy">
        <div className="library-title-row">
          <h1>Saved strips.</h1>
          {countLabel && <span className="library-count-badge">{countLabel}</span>}
        </div>
        <p>Your private photobooth gallery. Download, edit, or print anytime.</p>
      </div>
      <div className="library-account-pill">
        <span className="library-avatar" aria-hidden="true">{initial}</span>
        <span className="library-email">{user.email}</span>
        <button type="button" className="library-signout-btn" disabled={busy} onClick={signOut}
          aria-label="Sign out">
          <LogOut size={15} strokeWidth={2} aria-hidden="true" />
          <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
        </button>
      </div>
    </header>

    <p className="auth-error-banner library-alert" role="alert" hidden={!error}>{error}</p>
    <p className="account-status library-alert" role="status" hidden={!status}>{status}</p>

    {loading && !rows.length && <ul className="gallery-grid" aria-label="Loading saved strips" aria-busy="true">
      {Array.from({ length: 4 }, (_, index) => <li key={index} className="gallery-card gallery-skeleton" aria-hidden="true">
        <div className="gallery-stage">
          <div className="gallery-skeleton-strip" />
        </div>
        <div className="gallery-card-body">
          <div className="gallery-skeleton-line is-title" />
          <div className="gallery-skeleton-line is-meta" />
          <div className="gallery-skeleton-btn" />
        </div>
      </li>)}
    </ul>}

    {!rows.length && !loading && !error && <section className="library-empty-stage" aria-labelledby="empty-library-title">
      <div className="library-empty-art" aria-hidden="true">
        <div className="library-empty-strip library-empty-strip-back">
          <PhotoStrip layout={layoutById('duo')} shots={[samples[1], samples[3]]} frameId="pink-ribbon" imageLoading="lazy" />
        </div>
        <div className="library-empty-strip library-empty-strip-front">
          <PhotoStrip layout={layoutById('duo')} shots={[samples[0], samples[2]]} frameId="blue-checkered" imageLoading="lazy" />
        </div>
      </div>
      <div className="library-empty-copy">
        <h2 id="empty-library-title">Your keepsake gallery is ready.</h2>
        <p>Take photos in the booth or upload your favorites, customize the frame and film look, then choose <strong>Save strip</strong> to store it privately here.</p>
        <div className="actions library-empty-actions">
          <Link className="button button-primary" to="/layouts" onClick={reset}>
            <Aperture size={17} strokeWidth={1.85} aria-hidden="true" /> Take photos <ArrowRight size={16} strokeWidth={1.85} aria-hidden="true" />
          </Link>
          <UploadButton label="Upload photos" startNew />
        </div>
      </div>
    </section>}

    {rows.length > 0 && <ul className="gallery-grid" aria-label="Saved photo strips gallery">
      {rows.map(row => <GalleryCard key={row.id} userId={user.id} row={row}
        busy={busy}
        opening={opening === row.id}
        downloading={downloading === row.id}
        deleting={deleting === row.id}
        onEdit={open}
        onDownload={download}
        onDelete={setConfirmRow} />)}
    </ul>}

    {loading && rows.length > 0 && <p className="muted" role="status">Loading more strips…</p>}
    {!loading && (hasMore || (!rows.length && error)) &&
      <button type="button" className="button button-outline library-load-more" onClick={() => loadPage(rows.length)}>
        {error ? 'Retry loading' : 'Load more strips'}
      </button>}

    <Link className="button button-primary library-fab" to="/layouts" onClick={reset}
      aria-label="Start a new photo strip">
      <Camera size={18} strokeWidth={2.1} aria-hidden="true" />
      <span>New strip</span>
      <Plus size={15} strokeWidth={2.4} aria-hidden="true" />
    </Link>

    <dialog ref={confirmDialog} className="confirm-dialog" aria-labelledby="delete-strip-title"
      onCancel={event => { event.preventDefault(); setConfirmRow(null) }}>
      {confirmRow && <>
        <h2 id="delete-strip-title">Delete “{stripTitle(confirmRow)}”?</h2>
        <p>This permanently deletes the saved strip and its uploaded photos from your private gallery. This cannot be undone.</p>
        <div className="actions confirm-dialog-actions">
          <button type="button" className="button button-outline" onClick={() => setConfirmRow(null)}>Cancel</button>
          <button type="button" className="button button-danger" onClick={confirmDelete}>
            <Trash2 size={16} strokeWidth={1.85} aria-hidden="true" /> Delete strip
          </button>
        </div>
      </>}
    </dialog>
  </>
}

export default function SavedPage() {
  const { user, loading } = useAuth()
  if (!loading && !user) return <Navigate to="/sign-in" replace />

  return <main className="wrap flow-page library-page" id="main">
    {loading ? <>
      <header className="page-heading"><h1>Saved strips.</h1><p>Your private photobooth gallery. Download, edit, or print anytime.</p></header>
      <p role="status">Loading your account…</p>
    </> : <SessionLibrary user={user} key={user.id} />}
  </main>
}
