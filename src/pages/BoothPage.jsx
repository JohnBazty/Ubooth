import { ArrowLeft, ArrowRight, Camera, FlipHorizontal2, RotateCcw, SwitchCamera } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useSession } from '../context/PhotoBoothContext'
import { layoutById, samples } from '../data/layouts'
import { filters } from '../data/filters'
import { Photo } from '../components/PhotoStrip'

export default function BoothPage() {
  const { session, update } = useSession()
  const layout = layoutById(session.layoutId)
  const { camera, shots } = session
  const [capture, setCapture] = useState(null)
  const nextIndex = capture?.index ?? shots.length
  const preview = { ...samples[(nextIndex + camera.angle + (capture?.retake ? 1 : 0)) % samples.length], ...camera }
  const complete = shots.length === layout?.count

  useEffect(() => {
    if (!capture) return
    const timer = window.setTimeout(() => {
      if (capture.remaining > 1) {
        setCapture({ ...capture, remaining: capture.remaining - 1 })
      } else {
        update(previous => {
          const next = [...previous.shots]
          next[capture.index] = capture.photo
          return { shots: next }
        })
        setCapture(null)
      }
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [capture]) // A capture snapshots camera settings before the countdown.

  if (!layout) return <Navigate to="/layouts" replace />
  if (session.mode === 'upload') return <Navigate to="/editor" replace />

  function startCapture(index, retake = false) {
    const sampleIndex = samples.findIndex(sample => sample.src === shots[index]?.src)
    const pose = retake ? (Math.max(sampleIndex, 0) + 1) % samples.length : (index + camera.angle) % samples.length
    setCapture({ index, retake, remaining: camera.delay, photo: {
      ...samples[pose], mirrored: camera.mirrored, filter: camera.filter,
    } })
  }
  const setCamera = values => update({ camera: { ...camera, ...values } })

  return <main className="wrap flow-page" id="main">
    <Link to="/layouts" className="text-link"><ArrowLeft size={16} /> Layouts</Link>
    <header className="page-heading"><h1>Strike a pose.</h1><p>Try the booth with sample photos and a real countdown.</p></header>
    <div className="booth-grid">
      <div>
        <div className="camera-preview">
          <Photo shot={capture?.photo ?? preview} alt="Simulated camera preview" />
          <span className="camera-status"><span /> Sample camera</span>
          {capture && <div className="countdown" role="status" aria-live="polite">{capture.remaining}</div>}
        </div>
        <div className="camera-controls">
          <label>Timer <select value={camera.delay} disabled={!!capture} onChange={event => setCamera({ delay: Number(event.target.value) })}>
            {[3, 5, 10].map(seconds => <option key={seconds} value={seconds}>{seconds} sec</option>)}
          </select></label>
          <button type="button" className="button button-outline" disabled={!!capture} aria-pressed={camera.mirrored}
            onClick={() => setCamera({ mirrored: !camera.mirrored })}><FlipHorizontal2 size={17} /> Mirror</button>
          <button type="button" className="button button-outline" disabled={!!capture}
            onClick={() => setCamera({ angle: (camera.angle + 3) % samples.length })}><SwitchCamera size={17} /> Switch</button>
          <button type="button" className="button button-primary capture-button" disabled={!!capture || complete}
            onClick={() => startCapture(shots.length)}><Camera size={19} /> Capture</button>
        </div>
      </div>
      <aside className="panel booth-side">
        <h2>Your shots</h2>
        <p className="muted" role="status">{shots.length} of {layout.count} captured</p>
        <div className="shots">
          {Array.from({ length: layout.count }, (_, index) => <div className="shot-row" key={index}>
            {shots[index] ? <Photo shot={shots[index]} alt={'Shot ' + (index + 1)} /> : <span className="empty-shot">{index + 1}</span>}
            <span>Shot {index + 1}</span>
            {shots[index] && <button className="icon-button" type="button" disabled={!!capture}
              onClick={() => startCapture(index, true)} aria-label={'Retake shot ' + (index + 1)} title="Retake"><RotateCcw size={16} /></button>}
          </div>)}
        </div>
        <label className="field">Camera filter
          <select disabled={!!capture} value={camera.filter} onChange={event => setCamera({ filter: event.target.value })}>
            {filters.map(filter => <option value={filter.id} key={filter.id}>{filter.name}</option>)}
          </select>
        </label>
        {complete && !capture ? <Link className="button button-primary" to="/editor">Continue to Editor <ArrowRight size={17} /></Link>
          : <button className="button button-primary" disabled>Continue to Editor <ArrowRight size={17} /></button>}
      </aside>
    </div>
  </main>
}
