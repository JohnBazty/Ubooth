import { ArrowRight, Eye, Frame, SlidersHorizontal, Smile, SwatchBook, Type, WandSparkles } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useSession } from '../context/PhotoBoothContext'
import { layoutById } from '../data/layouts'
import PhotoStrip, { Photo } from '../components/PhotoStrip'
import EditorTools, { tabs } from '../components/EditorTools'
import FlowHeader from '../components/FlowHeader'

const tabIcons = { Frames: Frame, Filters: WandSparkles, Colors: SwatchBook, Stickers: Smile, Text: Type, Adjustments: SlidersHorizontal }

export default function EditorPage() {
  const { session, update } = useSession()
  const layout = layoutById(session.layoutId)
  const [tab, setTab] = useState('Frames')
  const [shotIndex, setShotIndex] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const drag = useRef(null)
  const preview = useRef(null)
  const tabButtons = useRef({})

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

  function navigateTabs(event, index) {
    const last = tabs.length - 1
    const next = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + last) % tabs.length,
      Home: 0,
      End: last,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    setTab(tabs[next])
    tabButtons.current[tabs[next]].focus()
  }

  function showPreview() {
    preview.current.focus({ preventScroll: true })
    preview.current.scrollIntoView({ block: 'start' })
  }

  const back = session.mode === 'upload' ? '/layouts' : '/booth'
  return <main className="wrap flow-page editor-page" id="main">
    <FlowHeader step="Edit" upload={session.mode === 'upload'} back={back}
      backLabel={session.mode === 'upload' ? 'Layouts' : 'Booth'} title="Make it yours."
      description={layout.name + ' · ' + layout.count + (layout.count === 1 ? ' photo' : ' photos')} />
    <div className="editor-grid">
      <div className="editor-preview">
        <section ref={preview} tabIndex={-1} className="preview-stage" aria-label="Live strip preview"
          onPointerMove={moveSticker} onLostPointerCapture={() => { drag.current = null }}>
          <PhotoStrip {...session} layout={layout} onStickerDown={startDrag} selectedSticker={tab === 'Stickers' ? selectedId : null} />
        </section>
        <div className="editor-shot-list" role="group" aria-label="Edit a photo">
          {session.shots.map((shot, index) => <button className="shot-row" key={index} aria-pressed={shotIndex === index}
            onClick={() => { setShotIndex(index); setTab('Filters'); tabButtons.current.Filters.focus() }}>
            <Photo shot={shot} adjustments={session.adjustments} />
            <span>Shot {index + 1}</span>
          </button>)}
        </div>
      </div>
      <section className="panel editor-tools" aria-label="Customize strip">
        <div className="editor-tabs" role="tablist" aria-label="Editor tools">
          {tabs.map((item, index) => {
            const Icon = tabIcons[item]
            return <button className="tab" role="tab" id={'tab-' + item} aria-controls="editor-tabpanel"
              key={item} tabIndex={item === tab ? 0 : -1} aria-selected={item === tab}
              ref={element => { tabButtons.current[item] = element }}
              onClick={() => setTab(item)} onKeyDown={event => navigateTabs(event, index)}>
              <Icon size={17} aria-hidden="true" />{item}
            </button>
          })}
        </div>
        <div className="editor-fields" role="tabpanel" id="editor-tabpanel" aria-labelledby={'tab-' + tab}>
          <EditorTools {...{ tab, session, update, shotIndex, setShotIndex, selectedId, setSelectedId }} />
        </div>
      </section>
    </div>
    <div className="flow-actions sticky-actions editor-finish">
      <button className="button button-outline preview-jump" onClick={showPreview}><Eye size={17} /> View strip</button>
      <Link className="button button-primary" to="/result">Finish editing <ArrowRight size={18} /></Link>
    </div>
  </main>
}
