import { useState } from 'react'
import { Check, Images, RotateCcw } from 'lucide-react'
import { adjustments, defaultAdjustments, filters } from '../data/filters'
import { categories, frameById, frames } from '../data/frames'
import { fontFamilies, fonts, palette, stickerCategories, stickerColors, stickers } from '../data/stickers'
import { layoutById, samples } from '../data/layouts'
import PhotoStrip, { Photo } from './PhotoStrip'

export const tabs = ['Frames', 'Filters', 'Colors', 'Stickers', 'Text', 'Adjustments']
const miniature = { ...layoutById('duo'), id: 'miniature' }

function isLightHex(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return false
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
  return (0.299 * r + 0.587 * g + 0.114 * b) > 165
}

function Slider({ label, value, min, max, change, unit = '' }) {
  return <label className="slider"><span>{label}<span aria-hidden="true">{value}{unit}</span></span>
    <input type="range" min={min} max={max} value={value} aria-valuetext={value + unit}
      onChange={event => change(Number(event.target.value))} />
  </label>
}

export default function EditorTools({ tab, session, update, shotIndex, setShotIndex, selectedId, setSelectedId }) {
  const [category, setCategory] = useState('All')
  const [stickerCategory, setStickerCategory] = useState('All')
  const [stickerColor, setStickerColor] = useState('#ffc801')
  const activeShot = session.shots[shotIndex ?? 0]
  const filterIsMixed = shotIndex === null && session.shots.some(shot => shot.filter !== activeShot.filter)
  const frame = frameById(session.frameId)
  const activeSticker = session.stickers.find(sticker => sticker.id === selectedId)
  const currentStickerColor = activeSticker?.color || stickerColor
  const setText = values => update(previous => ({ text: { ...previous.text, ...values } }))
  const setColor = (key, value) => update(previous => ({ colors: { ...previous.colors, [key]: value } }))
  const setShot = values => update(previous => ({
    shots: previous.shots.map((shot, index) => shotIndex === null || index === shotIndex ? { ...shot, ...values } : shot),
  }))
  const setSticker = values => update(previous => ({
    stickers: previous.stickers.map(sticker => sticker.id === selectedId ? { ...sticker, ...values } : sticker),
  }))

  function chooseStickerColor(color) {
    setStickerColor(color)
    if (activeSticker) setSticker({ color })
  }

  function addSticker(symbol, name) {
    const id = crypto.randomUUID()
    setSelectedId(id)
    update(previous => ({
      stickers: [...previous.stickers, { id, symbol, name, color: currentStickerColor, x: 72, y: 86, size: 30, rotation: -10 }],
    }))
  }

  if (tab === 'Frames') return <>
    <div className="editor-tool-header">
      <label className="field">Frame category
        <select value={category} onChange={event => setCategory(event.target.value)}>
          {categories.map(item => <option key={item} value={item}>{item === 'All' ? 'All frames' : item}</option>)}
        </select>
      </label>
      <p className="editor-current">Current frame <strong>{frame.name}</strong></p>
    </div>
    <div className="tool-grid">
      {frames.filter(item => category === 'All' || item.category === category).map(item => {
        const compatible = !item.layouts || item.layouts.includes(session.layoutId)
        return <button type="button" className="tool-tile" key={item.id} aria-pressed={session.frameId === item.id} disabled={!compatible}
          title={compatible ? item.name : 'Available for vertical strip layouts'}
          onClick={() => update(previous => ({ frameId: item.id, colors: { ...previous.colors, background: '' } }))}>
          <span className="frame-thumb" aria-hidden="true"><PhotoStrip layout={miniature} shots={samples} frameId={item.id} />
            {session.frameId === item.id && <span className="tile-check"><Check size={13} aria-hidden="true" /></span>}
          </span>
          <span>{item.name}{!compatible && <small className="tool-tile-note">Vertical strips only</small>}</span>
        </button>
      })}
    </div>
  </>

  if (tab === 'Filters') return <>
    <fieldset className="editor-filter-scope">
      <legend>Apply filter to</legend>
      <div className="editor-photo-options">
        <button type="button" aria-pressed={shotIndex === null} onClick={() => setShotIndex(null)}>
          <Images size={20} aria-hidden="true" /> All photos
        </button>
        {session.shots.map((shot, index) => <button type="button" key={index}
          aria-pressed={shotIndex === index} onClick={() => setShotIndex(index)}>
          <Photo shot={shot} adjustments={session.adjustments} /> Shot {index + 1}
        </button>)}
      </div>
    </fieldset>
    {filterIsMixed && <p className="muted tool-note">These shots use different filters. Choose a preset to match them.</p>}
    <Slider label="Intensity" min={0} max={100} value={activeShot.intensity} unit="%" change={intensity => setShot({ intensity })} />
    <button type="button" className="button button-outline editor-reset" onClick={() => setShot({ filter: 'original', intensity: 100 })}>
      <RotateCcw size={15} aria-hidden="true" /> Reset filter
    </button>
    <div className="tool-grid filter-grid">
      {filters.map(filter => {
        const selected = !filterIsMixed && activeShot.filter === filter.id
        return <button type="button" key={filter.id} className="tool-tile" aria-pressed={selected} onClick={() => setShot({ filter: filter.id })}>
          <span className="filter-thumb">
            <Photo shot={{ ...samples[0], filter: filter.id }} />
            {selected && <span className="tile-check"><Check size={13} aria-hidden="true" /></span>}
          </span>
          {filter.name}
        </button>
      })}
    </div>
  </>

  if (tab === 'Colors') return <>
    <label className="field color-label">Frame background<input type="color" value={session.colors.background || frame.background}
      onChange={event => setColor('background', event.target.value)} /></label>
    <div className="swatches" role="group" aria-label="Frame presets">
      {palette.map(([name, color]) => {
        const selected = (session.colors.background || frame.background) === color
        return <button type="button" key={color} aria-label={name + ' frame color'} title={name} aria-pressed={selected}
          style={{ background: color }} onClick={() => setColor('background', color)}>
          {selected && <span className="tile-check"><Check size={13} aria-hidden="true" /></span>}
        </button>
      })}
    </div>
    <label className="field color-label">Photo border<input type="color" value={session.colors.border}
      onChange={event => update(previous => ({
        colors: { ...previous.colors, border: event.target.value },
        adjustments: { ...previous.adjustments, border: previous.adjustments.border || 2 },
      }))} /></label>
    <button type="button" className="button button-outline" onClick={() => setColor('background', '')}>Use frame background</button>
  </>

  if (tab === 'Stickers') {
    const visibleStickers = stickers.filter(item => stickerCategory === 'All' || item.category === stickerCategory)
    return <>
      <p className="editor-current">Pick a color, tap a sticker to place it, then drag or resize it.</p>

      <div className="sticker-color-section">
        <div className="sticker-color-head">
          <span>{activeSticker ? 'Selected sticker color' : 'Sticker color'}</span>
          <label className="sticker-custom-color">
            <span>Custom</span>
            <input type="color" value={currentStickerColor} aria-label="Custom sticker color"
              onChange={event => chooseStickerColor(event.target.value)} />
          </label>
        </div>
        <div className="swatches sticker-color-swatches" role="group" aria-label="Sticker color presets">
          {stickerColors.map(([name, color]) => {
            const selected = currentStickerColor.toLowerCase() === color.toLowerCase()
            return <button type="button" key={color} aria-label={name + ' sticker color'} title={name}
              aria-pressed={selected} style={{ background: color }}
              onClick={() => chooseStickerColor(color)}>
              {selected && <span className="tile-check"><Check size={12} aria-hidden="true" /></span>}
            </button>
          })}
        </div>
      </div>

      <div className="sticker-categories" role="group" aria-label="Sticker category">
        {stickerCategories.map(item => <button type="button" key={item}
          className="sticker-cat-pill"
          aria-pressed={stickerCategory === item}
          onClick={() => setStickerCategory(item)}>
          {item}
        </button>)}
      </div>

      <div className="sticker-picker" role="group" aria-label="Add sticker"
        data-light-ink={isLightHex(currentStickerColor) || undefined}>
        {visibleStickers.map(item => <button type="button" key={item.name}
          className="sticker-pick-btn"
          aria-label={'Add ' + item.name} title={item.name}
          style={{ color: currentStickerColor }}
          onClick={() => addSticker(item.symbol, item.name)}>
          {item.symbol}
        </button>)}
      </div>

      {session.stickers.length > 0 && <label className="field">Placed sticker
        <select value={activeSticker?.id ?? ''} onChange={event => setSelectedId(event.target.value)}>
          <option value="">Select a sticker</option>
          {session.stickers.map((sticker, index) => <option value={sticker.id} key={sticker.id}>{index + 1}. {sticker.name}</option>)}
        </select></label>}
      {activeSticker && <>
        <Slider label="Size" min={14} max={65} value={activeSticker.size} change={size => setSticker({ size })} unit="px" />
        <Slider label="Rotation" min={-180} max={180} value={activeSticker.rotation} change={rotation => setSticker({ rotation })} unit="°" />
        <Slider label="Horizontal position" min={4} max={96} value={activeSticker.x} change={x => setSticker({ x })} unit="%" />
        <Slider label="Vertical position" min={4} max={96} value={activeSticker.y} change={y => setSticker({ y })} unit="%" />
        <button type="button" className="button button-outline" onClick={() => {
          update(previous => ({ stickers: previous.stickers.filter(sticker => sticker.id !== selectedId) }))
          setSelectedId(null)
        }}>Remove sticker</button>
      </>}
    </>
  }

  if (tab === 'Text') return <>
    <label className="field">Strip title<input value={session.text.title} maxLength={40} onChange={event => setText({ title: event.target.value })} /></label>
    <label className="field">Message<input value={session.text.message} maxLength={100} onChange={event => setText({ message: event.target.value })} /></label>
    <fieldset className="editor-filter-scope">
      <legend>Font</legend>
      <div className="font-picker-grid" role="group" aria-label="Strip font">
        {fonts.map(font => <button type="button" key={font} className="font-pick-btn"
          aria-pressed={session.text.font === font}
          style={{ fontFamily: fontFamilies[font] }}
          onClick={() => setText({ font })}>
          {font}
        </button>)}
      </div>
    </fieldset>
    <Slider label="Text size" min={9} max={27} value={session.text.size} change={size => setText({ size })} unit="px" />
    <label className="field color-label">Text color<input type="color" value={session.text.color || frame.ink} onChange={event => setText({ color: event.target.value })} /></label>
    <label className="check-label"><input type="checkbox" checked={session.text.date} onChange={event => setText({ date: event.target.checked })} /> Add date stamp</label>
  </>

  const uploadedIndices = session.shots
    .map((shot, index) => shot.uploaded ? index : -1)
    .filter(index => index >= 0)
  const alignIndex = uploadedIndices.includes(shotIndex) ? shotIndex : uploadedIndices[0]
  const alignShot = alignIndex !== undefined ? session.shots[alignIndex] : null
  const setAlignedShot = values => update(previous => ({
    shots: previous.shots.map((shot, index) => index === alignIndex ? { ...shot, ...values } : shot),
  }))

  return <>
    {alignShot && <>
      <fieldset className="editor-filter-scope">
        <legend>Align uploaded photo (or drag on preview)</legend>
        {uploadedIndices.length > 1 && <div className="editor-photo-options">
          {uploadedIndices.map(index => <button type="button" key={index}
            aria-pressed={alignIndex === index} onClick={() => setShotIndex(index)}>
            <Photo shot={session.shots[index]} adjustments={session.adjustments} /> Shot {index + 1}
          </button>)}
        </div>}
      </fieldset>
      <Slider label="Photo zoom" min={100} max={220} value={Math.round((alignShot.zoom ?? 1) * 100)} unit="%"
        change={value => setAlignedShot({ zoom: Number((value / 100).toFixed(2)) })} />
      <Slider label="Horizontal align" min={0} max={100} value={alignShot.posX ?? 50} unit="%" change={posX => setAlignedShot({ posX })} />
      <Slider label="Vertical align" min={0} max={100} value={alignShot.posY ?? 46} unit="%" change={posY => setAlignedShot({ posY })} />
      <button type="button" className="button button-outline editor-reset" onClick={() => setAlignedShot({ posX: 50, posY: 46, zoom: 1 })}>
        <RotateCcw size={15} aria-hidden="true" /> Center photo
      </button>
    </>}

    {adjustments.map(([key, label, min, max]) => <Slider key={key} label={label} min={min} max={max}
      value={session.adjustments[key]} unit={['spacing', 'border'].includes(key) ? 'px' : '%'}
      change={value => update(previous => ({ adjustments: { ...previous.adjustments, [key]: value } }))} />)}
    <button type="button" className="button button-outline" onClick={() => update({ adjustments: defaultAdjustments })}>Reset adjustments</button>
  </>
}
