import { Aperture, ArrowRight, Check } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useSession } from '../context/PhotoBoothContext'
import { layouts, layoutById } from '../data/layouts'
import { frames } from '../data/frames'
import UploadButton from '../components/UploadButton'
import FlowHeader from '../components/FlowHeader'

export default function LayoutPage() {
  const { session, chooseLayout, reset } = useSession()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const featuredFrame = frames.find(frame => frame.id === params.get('frame'))
  const selected = layoutById(session.layoutId)
  const upload = session.mode === 'upload'
  const fitsFrame = layout => !featuredFrame?.layouts || featuredFrame.layouts.includes(layout.id)
  const description = featuredFrame
    ? 'Starting with ' + featuredFrame.name + '. Pick a photo layout below.'
    : upload ? 'Choose how to arrange the photos you uploaded.' : 'A classic strip, a little collage, or a single favorite.'
  return <main className="wrap flow-page" id="main">
    <FlowHeader step="Layout" upload={upload} back="/" backLabel="Home" title="Pick a layout." description={description} />
    {upload && <div className="upload-summary">
      <div className="upload-thumbs">{session.uploads.map((photo, index) => <img key={photo.src} src={photo.src} alt={'Upload ' + (index + 1)} />)}</div>
      <span>{session.uploads.length} {session.uploads.length === 1 ? 'photo' : 'photos'} uploaded</span>
      <UploadButton label="Replace photos" />
      <button type="button" className="button button-outline" onClick={reset}>
        <Aperture size={16} strokeWidth={1.85} aria-hidden="true" /> Use camera instead
      </button>
    </div>}
    <div className="layout-grid" role="group" aria-label="Photo layout">
      {layouts.map(layout => {
        const disabled = upload && layout.count > session.uploads.length
        const active = selected?.id === layout.id
        return <button className="layout-card" key={layout.id} type="button" disabled={disabled}
          aria-pressed={active} onClick={() => {
            chooseLayout(layout.id, featuredFrame?.id)
            if (!upload) navigate('/booth', { state: { autoCamera: true } })
          }}>
          <span className="layout-art">
            <span className={'layout-mini mini-' + layout.id} style={{ '--columns': layout.columns, '--shot-ratio': layout.ratio }}>
              {Array.from({ length: layout.count }, (_, i) => <span key={i} />)}
            </span>
          </span>
          <span className="layout-name">{layout.name}{active && <Check size={17} aria-hidden="true" />}</span>
          <span className="muted">{layout.count} {layout.count === 1 ? 'photo' : 'photos'}</span>
        </button>
      })}
    </div>
    <div className="flow-actions sticky-actions">
      <p className="selection-summary" role="status">{selected
        ? selected.name + (upload && selected.count < session.uploads.length ? ' · Uses the first ' + selected.count + (selected.count === 1 ? ' photo' : ' photos') : '') +
          (!fitsFrame(selected) ? ' · Starts with Classic White' : '')
        : featuredFrame?.layouts ? featuredFrame.name + ' fits the vertical strip layouts' : 'Select a layout to continue'}</p>
      <button type="button" className="button button-primary" disabled={!selected}
        onClick={() => navigate(upload ? '/editor' : '/booth', upload ? undefined : { state: { autoCamera: true } })}>
        {upload ? 'Edit photo strip' : 'Open camera booth'} <ArrowRight size={17} strokeWidth={1.85} aria-hidden="true" />
      </button>
    </div>
  </main>
}
