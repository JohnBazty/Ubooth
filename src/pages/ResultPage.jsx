import { PenLine, RotateCcw } from 'lucide-react'
import { useRef } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useSession } from '../context/PhotoBoothContext'
import { layoutById } from '../data/layouts'
import PhotoStrip from '../components/PhotoStrip'
import FlowHeader from '../components/FlowHeader'
import StripExports from '../components/StripExports'
import SaveStrip from '../components/SaveStrip'

export default function ResultPage() {
  const { session, reset } = useSession()
  const previewRef = useRef(null)
  const layout = layoutById(session.layoutId)
  if (!layout || session.shots.length < layout.count) return <Navigate to="/editor" replace />

  return <main className="wrap flow-page" id="main">
    <FlowHeader step="Preview" upload={session.mode === 'upload'} title="Your little keepsake."
      description="Download your photo strip or send it to a printer." />
    <div className="result-grid">
      <section ref={previewRef} className="preview-stage result-stage" aria-label="Finished photo strip"><PhotoStrip {...session} layout={layout} /></section>
      <div className="result-copy">
        <StripExports previewRef={previewRef} frameId={session.frameId} layout={layout} />
        <div className="actions result-session-actions">
          <SaveStrip session={session} />
          <Link to="/editor" className="button button-outline"><PenLine size={16} strokeWidth={1.85} aria-hidden="true" /> Back to editor</Link>
          <Link to="/layouts" className="button button-outline" onClick={reset}><RotateCcw size={16} strokeWidth={1.85} aria-hidden="true" /> Start a new strip</Link>
        </div>
      </div>
    </div>
  </main>
}
