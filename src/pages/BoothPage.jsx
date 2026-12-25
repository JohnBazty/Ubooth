import { ArrowRight, Camera, FlipHorizontal2, RotateCcw, SwitchCamera } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useSession } from '../context/PhotoBoothContext'
import { layoutById, samples } from '../data/layouts'
import { filters } from '../data/filters'
import { Photo } from '../components/PhotoStrip'
import FlowHeader from '../components/FlowHeader'

export default function BoothPage() {
  const { session, update } = useSession()
  const layout = layoutById(session.layoutId)
  const { camera, shots } = session
  const [capture, setCapture] = useState(null)
  const preview = { ...samples[(shots.length + camera.angle) % samples.length], ...camera }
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
    setCapture({ index, remaining: camera.delay, photo: {
      ...samples[pose], mirrored: camera.mirrored, filter: camera.filter,
    } })
  }
  const setCamera = values => update({ camera: { ...camera, ...values } })

  return <main className="wrap flow-page booth-page" id="main">
    <FlowHeader step="Capture" back="/layouts" backLabel="Layouts" title="Strike a pose."
      description="Try the booth with sample photos and a real countdown." />
    <div className="booth-grid">
      <div>
        <div className="camera-preview">
          <Photo shot={capture?.photo ?? preview} alt="Simulated camera preview" />
          <span className="camera-status"><span /> Sample camera</span>
          <span className="camera-shot">{complete && !capture ? 'All shots captured' : 'Shot ' + ((capture?.index ?? shots.length) + 1) + ' of ' + layout.count}</span>
          <div className="countdown" role="status" aria-atomic="true" data-active={Boolean(capture)}>
            {capture && <><span className="sr-only">Taking photo in </span>{capture.remaining}</>}
          </div>
        </div>
        <div className="camera-controls">
          <label>Timer <select value={camera.delay} disabled={!!capture} onChange={event => setCamera({ delay: Number(event.target.value) })}>
            {[3, 5, 10].map(seconds => <option key={seconds} value={seconds}>{seconds} sec</option>)}
          </select></label>
          <button type="button" className="button button-outline" disabled={!!capture} aria-pressed={camera.mirrored}
            onClick={() => setCamera({ mirrored: !camera.mirrored })}><FlipHorizontal2 size={17} /> Mirror</button>
          <button type="button" className="button button-outline" disabled={!!capture}
            onClick={() => setCamera({ angle: (camera.angle + 3) % samples.length })}><SwitchCamera size={17} /> Switch pose</button>
          <label className="camera-filter">Filter
            <select disabled={!!capture} value={camera.filter} onChange={event => setCamera({ filter: event.target.value })}>
              {filters.map(filter => <option value={filter.id} key={filter.id}>{filter.name}</option>)}
            </select>
          </label>
        </div>
      </div>
      <aside className="panel booth-side">
        <div className="shots-header"><h2>Your shots</h2>
          <p className="muted" role="status">{shots.length} of {layout.count} captured</p></div>
        <div className="shots">
          {Array.from({ length: layout.count }, (_, index) => <div className="shot-row" key={index}>
            {shots[index] ? <Photo shot={shots[index]} /> : <span className="empty-shot" aria-hidden="true"><Camera size={17} /></span>}
            <span>Shot {index + 1}</span>
            {shots[index] && <button className="icon-button" type="button" disabled={!!capture}
              onClick={() => startCapture(index, true)} aria-label={'Retake shot ' + (index + 1)} title="Retake"><RotateCcw size={16} /></button>}
          </div>)}
        </div>
      </aside>
    </div>
    <div className="flow-actions sticky-actions">
      {capture ? <button className="button button-outline" onClick={() => setCapture(null)}>Cancel countdown</button>
        : complete ? <Link className="button button-primary" to="/editor">Continue to editor <ArrowRight size={17} /></Link>
          : <button className="button button-primary" onClick={() => startCapture(shots.length)}><Camera size={19} /> Capture shot {shots.length + 1}</button>}
    </div>
  </main>
}
