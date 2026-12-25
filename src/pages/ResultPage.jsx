import { ArrowLeft, Download, Plus, Printer } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { useSession } from '../context/PhotoBoothContext'
import { layoutById } from '../data/layouts'
import PhotoStrip from '../components/PhotoStrip'

export default function ResultPage() {
  const { session, reset } = useSession()
  const layout = layoutById(session.layoutId)
  if (!layout || session.shots.length < layout.count) return <Navigate to="/editor" replace />

  return <main className="wrap flow-page" id="main">
    <div className="result-grid">
      <div className="preview-stage result-stage"><PhotoStrip {...session} layout={layout} /></div>
      <div className="result-copy">
        <h1>Your little keepsake.</h1>
        <p>Your photo strip is ready to preview.</p>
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
