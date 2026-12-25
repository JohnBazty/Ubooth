import { ArrowLeft, Download, Plus, Printer } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { useSession } from '../context/PhotoBoothContext'
import { layoutById } from '../data/layouts'
import PhotoStrip from '../components/PhotoStrip'
import FlowHeader from '../components/FlowHeader'

export default function ResultPage() {
  const { session, reset } = useSession()
  const layout = layoutById(session.layoutId)
  if (!layout || session.shots.length < layout.count) return <Navigate to="/editor" replace />

  return <main className="wrap flow-page" id="main">
    <FlowHeader step="Preview" upload={session.mode === 'upload'} title="Your little keepsake."
      description="Your photo strip is ready to preview." />
    <div className="result-grid">
      <section className="preview-stage result-stage" aria-label="Finished photo strip"><PhotoStrip {...session} layout={layout} /></section>
      <div className="result-copy">
        <div className="actions">
          <Link to="/editor" className="button button-outline"><ArrowLeft size={16} /> Edit again</Link>
          <Link to="/layouts" className="button button-primary" onClick={reset}><Plus size={18} /> Start new session</Link>
        </div>
        <div className="export-panel">
          <p id="export-note">Download and print are planned for Phase 3.</p>
          <div className="actions">
            <button className="button button-outline" disabled aria-describedby="export-note"><Download size={16} /> PNG</button>
            <button className="button button-outline" disabled aria-describedby="export-note"><Download size={16} /> JPG</button>
            <button className="button button-outline" disabled aria-describedby="export-note"><Printer size={16} /> Print</button>
          </div>
        </div>
      </div>
    </div>
  </main>
}
