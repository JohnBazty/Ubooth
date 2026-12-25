import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../context/PhotoBoothContext'

export default function UploadButton({ label = 'Upload photos', startNew = false }) {
  const input = useRef(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { addUploads } = useSession()
  const navigate = useNavigate()

  async function handleChange(event) {
    const files = Array.from(event.target.files)
    event.target.value = ''
    if (!files.length) return
    setBusy(true)
    setError('')
    const message = await addUploads(files, startNew)
    setBusy(false)
    if (message) setError(message)
    if (message === '') navigate('/layouts')
  }

  return <div className="upload-control">
    <button className="button button-outline" type="button" disabled={busy} onClick={() => input.current.click()}>
      <Upload size={16} strokeWidth={1.85} aria-hidden="true" /> {busy ? 'Opening photos…' : label}
    </button>
    <input ref={input} type="file" accept="image/*" multiple hidden onChange={handleChange} aria-label={label} />
    <p className="error" role="alert" hidden={!error}>{error}</p>
  </div>
}
