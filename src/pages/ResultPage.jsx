import { Ban, Palette, PenLine, RotateCcw } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useSession } from '../context/PhotoBoothContext'
import { layoutById } from '../data/layouts'
import { backdropCss, stripBackdrops } from '../data/backdrops'
import PhotoStrip from '../components/PhotoStrip'
import FlowHeader from '../components/FlowHeader'
import StripExports from '../components/StripExports'
import SaveStrip from '../components/SaveStrip'

export default function ResultPage() {
  const { session, reset } = useSession()
  const previewRef = useRef(null)
  const [backdropId, setBackdropId] = useState('none')
  const [customColor, setCustomColor] = useState('#e8dfd1')
  const layout = layoutById(session.layoutId)
  if (!layout || session.shots.length < layout.count) return <Navigate to="/editor" replace />

  const backdrop = backdropId === 'custom'
    ? { id: 'custom', name: 'Custom (' + customColor.toUpperCase() + ')', type: 'solid', color: customColor }
    : (stripBackdrops.find(item => item.id === backdropId) ?? stripBackdrops[0])
  const hasBackdrop = backdrop.type !== 'none'

  return <main className="wrap flow-page" id="main">
    <FlowHeader step="Preview" upload={session.mode === 'upload'} title="Your little keepsake."
      description="Pick an optional background, then download or print your strip." />
    <div className="result-grid">
      <section ref={previewRef} className="preview-stage result-stage" aria-label="Finished photo strip">
        {hasBackdrop
          ? <div className="result-backdrop-mat" style={{ background: backdropCss(backdrop) }}>
              <PhotoStrip {...session} layout={layout} />
            </div>
          : <PhotoStrip {...session} layout={layout} />}
      </section>
      <div className="result-copy">
        <section className="backdrop-picker" aria-labelledby="backdrop-picker-title">
          <div className="backdrop-picker-head">
            <h2 id="backdrop-picker-title">Strip background</h2>
            <span className="backdrop-picker-current">{backdrop.name}</span>
          </div>
          <div className="backdrop-swatches" role="group" aria-label="Choose a download background">
            {stripBackdrops.map(item => <button key={item.id} type="button"
              className={'backdrop-swatch' + (item.type === 'none' ? ' is-none' : '')}
              aria-label={item.name}
              title={item.name}
              aria-pressed={backdropId === item.id}
              style={item.type === 'none' ? undefined : { background: backdropCss(item) }}
              onClick={() => setBackdropId(item.id)}>
              {item.type === 'none' && <Ban size={17} strokeWidth={2} aria-hidden="true" />}
            </button>)}
            <label className={'backdrop-swatch backdrop-swatch-custom' + (backdropId === 'custom' ? ' is-active' : '')}
              title="Custom background color">
              <Palette size={16} strokeWidth={2} aria-hidden="true" />
              <input type="color" value={customColor} aria-label="Custom background color"
                onChange={event => {
                  setCustomColor(event.target.value)
                  setBackdropId('custom')
                }} />
            </label>
          </div>
        </section>

        <StripExports previewRef={previewRef} frameId={session.frameId} layout={layout} backdrop={backdrop} />
        <div className="actions result-session-actions">
          <SaveStrip session={session} />
          <Link to="/editor" className="button button-outline"><PenLine size={16} strokeWidth={1.85} aria-hidden="true" /> Back to editor</Link>
          <Link to="/layouts" className="button button-outline" onClick={reset}><RotateCcw size={16} strokeWidth={1.85} aria-hidden="true" /> Start a new strip</Link>
        </div>
      </div>
    </div>
  </main>
}
