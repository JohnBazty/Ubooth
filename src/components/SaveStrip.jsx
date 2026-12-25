import { useRef, useState } from 'react'
import { Bookmark } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { savePhotoSession } from '../lib/savedSessions'

function SaveToAccount({ user, session }) {
  const attempt = useRef(null)
  const [status, setStatus] = useState('idle')

  async function save() {
    if (status === 'saving' || status === 'saved') return
    setStatus('saving')
    try {
      attempt.current ??= crypto.randomUUID()
      await savePhotoSession(user.id, attempt.current, session)
      setStatus('saved')
    } catch {
      setStatus('failed')
    }
  }

  return <section className="save-strip" aria-label="Save to private library">
    {status === 'saved' ? <><p role="status">Saved to your private library.</p><Link className="button button-outline" to="/saved">View saved strips</Link></>
      : <button className="button button-outline" type="button" disabled={status === 'saving'} onClick={save}>
        <Bookmark size={17} aria-hidden="true" /> {status === 'saving' ? 'Saving…' : session.savedId ? 'Save a copy' : 'Save strip'}
      </button>}
    {status === 'failed' && <p className="error" role="alert">The strip could not be saved. Try again.</p>}
  </section>
}

export default function SaveStrip({ session }) {
  const { user, configured, loading } = useAuth()
  if (loading || !configured) return null
  return user
    ? <SaveToAccount key={user.id} user={user} session={session} />
    : <Link className="button button-outline" to="/sign-in" state={{ returnTo: '/result' }}><Bookmark size={17} /> Sign in to save</Link>
}
