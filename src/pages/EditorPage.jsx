import { ArrowRight, Frame, Maximize2, Palette, SlidersHorizontal, Sticker, Type, WandSparkles, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useSession } from '../context/PhotoBoothContext'
import { layoutById } from '../data/layouts'
import PhotoStrip from '../components/PhotoStrip'
import EditorTools, { tabs } from '../components/EditorTools'
import FlowHeader from '../components/FlowHeader'
import './editor.css'

const tabIcons = { Frames: Frame, Filters: WandSparkles, Colors: Palette, Stickers: Sticker, Text: Type, Adjustments: SlidersHorizontal }

export default function EditorPage() {
  const { session, update } = useSession()
  const layout = layoutById(session.layoutId)
  const [tab, setTab] = useState('Frames')
  const [shotIndex, setShotIndex] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [previewVisible, setPreviewVisible] = useState(true)
  const drag = useRef(null)
  const photoDrag = useRef(null)
  const fullPreview = useRef(null)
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

  function startPhotoDrag(event, index, shot) {
    setShotIndex(index)
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.preventDefault()
    try { event.currentTarget.setPointerCapture(event.pointerId) } catch {}
    const bounds = event.currentTarget.getBoundingClientRect()
    photoDrag.current = {
      index,
      startX: event.clientX,
      startY: event.clientY,
      posX: shot.posX ?? 50,
      posY: shot.posY ?? 46,
      mirrored: Boolean(shot.mirrored),
      width: Math.max(1, bounds.width),
      height: Math.max(1, bounds.height),
    }
  }

  function handleStageMove(event) {
    if (drag.current) {
      moveSticker(event)
      return
    }
    if (!photoDrag.current) return
    const { index, startX, startY, posX, posY, mirrored, width, height } = photoDrag.current
    const clamp = value => Math.min(100, Math.max(0, Math.round(value)))
    const dirX = mirrored ? 1 : -1
    const nextX = clamp(posX + ((event.clientX - startX) / width) * 140 * dirX)
    const nextY = clamp(posY - ((event.clientY - startY) / height) * 140)
    update(previous => ({
      shots: previous.shots.map((item, i) => i === index ? { ...item, posX: nextX, posY: nextY } : item),
    }))
  }

  function endStageDrag() {
    drag.current = null
    photoDrag.current = null
  }

  function navigateTabs(event, index) {
    const last = tabs.length - 1
    const next = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + last) % tabs.length,
      ArrowDown: (index + 3) % tabs.length,
      ArrowUp: (index + 3) % tabs.length,
      Home: 0,
      End: last,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    setTab(tabs[next])
    tabButtons.current[tabs[next]].focus()
  }

  const back = session.savedId ? '/saved' : session.mode === 'upload' ? '/layouts' : '/booth'
  const hasUploadedPhotos = session.shots.some(shot => shot.uploaded)
  return <main className="wrap flow-page editor-page" id="main">
    <FlowHeader step="Edit" upload={session.mode === 'upload'} back={back}
      backLabel={session.savedId ? 'Saved strips' : session.mode === 'upload' ? 'Layouts' : 'Booth'} title="Make it yours."
      description={layout.name + ' · ' + layout.count + (layout.count === 1 ? ' photo' : ' photos')} />
    <div className="editor-grid">
      <section className="editor-preview" aria-labelledby="editor-preview-title">
        <div className="editor-preview-bar">
          <div>
            <h2 id="editor-preview-title">Live preview</h2>
            {hasUploadedPhotos && <p className="editor-drag-hint">Drag any uploaded photo to align it.</p>}
          </div>
          <button className="button button-outline" type="button" aria-controls="editor-live-strip" aria-expanded={previewVisible}
            onClick={() => setPreviewVisible(visible => !visible)}>{previewVisible ? 'Hide preview' : 'Show preview'}</button>
        </div>
        <div id="editor-live-strip" hidden={!previewVisible}>
          <div className="preview-stage editor-stage" tabIndex={0} role="region" aria-label="Live strip preview"
            onPointerMove={handleStageMove} onPointerUp={endStageDrag} onPointerCancel={endStageDrag} onLostPointerCapture={endStageDrag}>
            <PhotoStrip {...session} layout={layout}
              onStickerDown={startDrag} selectedSticker={tab === 'Stickers' ? selectedId : null}
              onPhotoDown={startPhotoDrag} selectedPhoto={tab === 'Adjustments' ? (shotIndex ?? 0) : null} />
          </div>
        </div>
      </section>
      <section className="panel editor-tools" aria-label="Customize strip">
        <div className="editor-tabs" role="tablist" aria-label="Editor tools">
          {tabs.map((item, index) => {
            const Icon = tabIcons[item]
            return <button type="button" className="tab" role="tab" id={'tab-' + item} aria-controls="editor-tabpanel"
              key={item} tabIndex={item === tab ? 0 : -1} aria-selected={item === tab}
              ref={element => { tabButtons.current[item] = element }}
              onClick={() => setTab(item)} onKeyDown={event => navigateTabs(event, index)}>
              <Icon size={16} strokeWidth={1.85} aria-hidden="true" />{item}
            </button>
          })}
        </div>
        <div className="editor-fields" role="tabpanel" id="editor-tabpanel" aria-labelledby={'tab-' + tab}>
          <EditorTools {...{ tab, session, update, shotIndex, setShotIndex, selectedId, setSelectedId }} />
        </div>
      </section>
    </div>
    <div className="flow-actions sticky-actions editor-finish">
      <button className="button button-outline" type="button" onClick={() => fullPreview.current.showModal()}><Maximize2 size={16} strokeWidth={1.85} aria-hidden="true" /> Full preview</button>
      <Link className="button button-primary" to="/result">Preview &amp; export <ArrowRight size={17} strokeWidth={1.85} aria-hidden="true" /></Link>
    </div>
    <dialog className="editor-full-preview" ref={fullPreview} aria-labelledby="editor-full-preview-title">
      <div className="editor-preview-bar">
        <h2 id="editor-full-preview-title">Full strip preview</h2>
        <form method="dialog"><button type="submit" className="button button-outline" autoFocus><X size={16} aria-hidden="true" /> Close</button></form>
      </div>
      <div className="preview-stage editor-expanded-stage"><PhotoStrip {...session} layout={layout} /></div>
    </dialog>
  </main>
}
