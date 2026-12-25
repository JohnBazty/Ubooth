import { ArrowRight, Check } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../context/PhotoBoothContext'
import { layouts, layoutById } from '../data/layouts'
import UploadButton from '../components/UploadButton'
import FlowHeader from '../components/FlowHeader'

export default function LayoutPage() {
  const { session, chooseLayout } = useSession()
  const navigate = useNavigate()
  const selected = layoutById(session.layoutId)
  const upload = session.mode === 'upload'
  return <main className="wrap flow-page" id="main">
    <FlowHeader step="Layout" upload={upload} back="/" backLabel="Home" title="Pick a layout."
      description={upload ? 'Choose how to arrange the photos you uploaded.' : 'A classic strip, a little collage, or a single favorite.'} />
    {upload && <div className="upload-summary">
      <div className="upload-thumbs">{session.uploads.map((photo, index) => <img key={photo.src} src={photo.src} alt={'Upload ' + (index + 1)} />)}</div>
      <span>{session.uploads.length} {session.uploads.length === 1 ? 'photo' : 'photos'} uploaded</span>
      <UploadButton label="Replace photos" />
    </div>}
    <div className="layout-grid" role="group" aria-label="Photo layout">
      {layouts.map(layout => {
        const disabled = upload && layout.count > session.uploads.length
        const active = selected?.id === layout.id
        return <button className="layout-card" key={layout.id} type="button" disabled={disabled}
          aria-pressed={active} onClick={() => chooseLayout(layout.id)}>
          <span className="layout-art">
            <span className={'layout-mini mini-' + layout.id} style={{ '--columns': layout.columns, '--shot-ratio': layout.ratio }}>
              {Array.from({ length: layout.count }, (_, i) => <span key={i} />)}
            </span>
          </span>
          <span className="layout-name">{layout.name}{active && <Check size={17} />}</span>
          <span className="muted">{layout.count} {layout.count === 1 ? 'photo' : 'photos'}</span>
        </button>
      })}
    </div>
    <div className="flow-actions sticky-actions">
      <p className="selection-summary" role="status">{selected
        ? selected.name + (upload && selected.count < session.uploads.length ? ' · Uses the first ' + selected.count + (selected.count === 1 ? ' photo' : ' photos') : '')
        : 'Select a layout to continue'}</p>
      <button className="button button-primary" disabled={!selected} onClick={() => navigate(upload ? '/editor' : '/booth')}>Continue <ArrowRight size={18} /></button>
    </div>
  </main>
}
