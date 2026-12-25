import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useSession } from '../context/PhotoBoothContext'
import { layoutById } from '../data/layouts'
import PhotoStrip, { Photo } from '../components/PhotoStrip'
import EditorTools, { tabs } from '../components/EditorTools'

export default function EditorPage() {
  const { session, update } = useSession()
  const layout = layoutById(session.layoutId)
  const [tab, setTab] = useState('Frames')
  const [shotIndex, setShotIndex] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const drag = useRef(null)

  if (!layout) return <Navigate to="/layouts" replace />
  if (session.shots.length < layout.count) return <Navigate to={session.mode === 'upload' ? '/layouts' : '/booth'} replace />

  function startDrag(event, sticker) {
    setSelectedId(sticker.id)
    setTab('Stickers')
    if (event.type !== 'pointerdown' || event.button !== 0) return
    const target = event.currentTarget
    target.setPointerCapture(event.pointerId)
    drag.current = {
      id: sticker.id, startX: event.clientX, startY: event.clientY,
      x: sticker.x, y: sticker.y, bounds: target.parentElement.getBoundingClientRect(),
    }
  }

  function moveSticker(event) {
    if (!drag.current) return
    const { id, startX, startY, x, y, bounds } = drag.current
    const clamp = value => Math.min(96, Math.max(4, Math.round(value)))
    update(previous => ({ stickers: previous.stickers.map(sticker => sticker.id === id ? {
      ...sticker,
      x: clamp(x + (event.clientX - startX) / bounds.width * 100),
      y: clamp(y + (event.clientY - startY) / bounds.height * 100),
    } : sticker) }))
  }

  const back = session.mode === 'upload' ? '/layouts' : '/booth'
  return <main className="wrap flow-page editor-page" id="main">
    <Link to={back} className="text-link"><ArrowLeft size={16} /> {session.mode === 'upload' ? 'Layouts' : 'Booth'}</Link>
    <header className="page-heading"><h1>Make it yours.</h1><p>{layout.name} · {layout.count} {layout.count === 1 ? 'photo' : 'photos'}</p></header>
    <div className="editor-grid">
      <section className="panel editor-tools" aria-label="Customize strip">
        <div className="editor-tabs" role="group" aria-label="Editor tools">
          {tabs.map(item => <button className="tab" key={item} aria-pressed={item === tab} onClick={() => setTab(item)}>{item}</button>)}
        </div>
        <div className="editor-fields">
          <EditorTools {...{ tab, session, update, shotIndex, setShotIndex, selectedId, setSelectedId }} />
        </div>
      </section>
      <section className="preview-stage" aria-label="Live strip preview"
        onPointerMove={moveSticker} onLostPointerCapture={() => { drag.current = null }}>
        <PhotoStrip {...session} layout={layout} onStickerDown={startDrag} selectedSticker={tab === 'Stickers' ? selectedId : null} />
      </section>
      <aside className="panel editor-shots">
        <h2>Your photos</h2>
        <div className="editor-shot-list">
          {session.shots.map((shot, index) => <button className="shot-row" key={index} aria-pressed={shotIndex === index}
            onClick={() => { setShotIndex(index); setTab('Filters') }}>
            <Photo shot={shot} adjustments={session.adjustments} />
            <span>Shot {index + 1}</span>
          </button>)}
        </div>
      </aside>
    </div>
    <div className="flow-actions editor-finish"><Link className="button button-primary" to="/result">Finish editing <ArrowRight size={18} /></Link></div>
  </main>
}
