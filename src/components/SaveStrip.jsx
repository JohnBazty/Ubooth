import { useRef, useState } from 'react'
import { Bookmark } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { savePhotoSession } from '../lib/savedSessions'

function describeSaveError(failure) {
  const message = String(failure?.message ?? '')
  if (/jwt|auth|session|not authenticated/i.test(message) || failure?.status === 401) {
    return 'Your sign-in session expired. Sign in again and retry saving.'
  }
  if (/size|large|payload/i.test(message) || failure?.statusCode === '413') {
    return 'One of the photos is too large to store. Try smaller photos and save again.'
  }
  return 'The strip could not be saved. Check your connection and try again.'
}

function SaveToAccount({ user, session }) {
  const attempt = useRef(null)
  const [status, setStatus] = useState('idle')
  const [errorMessage, setErrorMessage] = useState('')

  async function save() {
    if (status === 'saving' || status === 'saved') return
    setStatus('saving')
    setErrorMessage('')
    try {
      attempt.current ??= crypto.randomUUID()
      await savePhotoSession(user.id, attempt.current, session)
      setStatus('saved')
    } catch (failure) {
      setErrorMessage(describeSaveError(failure))
      setStatus('failed')
    }
  }

  return <section className="save-strip" aria-label="Save to private library">
    {status === 'saved' ? <Link className="button button-outline" to="/saved">View saved strips</Link>
      : <button className="button button-outline" type="button" disabled={status === 'saving'} onClick={save}>
        <Bookmark size={17} aria-hidden="true" /> {status === 'saving' ? 'Saving…' : session.savedId ? 'Save a copy' : 'Save strip'}
      </button>}
    <p role="status" hidden={status !== 'saved'}>Saved to your private library.</p>
    <p className="error" role="alert" hidden={!errorMessage}>{errorMessage}</p>
  </section>
}

export default function SaveStrip({ session }) {
  const { user, configured, loading, openAuthModal } = useAuth()
  if (loading || !configured) return null
  return user
    ? <SaveToAccount key={user.id} user={user} session={session} />
    : <button type="button" className="button button-outline" onClick={() => openAuthModal('sign-in')}>
      <Bookmark size={16} strokeWidth={1.85} aria-hidden="true" /> Sign in to save
    </button>
}
