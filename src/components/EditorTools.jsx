import { useState } from 'react'
import { Check } from 'lucide-react'
import { adjustments, defaultAdjustments, filters } from '../data/filters'
import { categories, frameById, frames } from '../data/frames'
import { fonts, palette, stickers } from '../data/stickers'
import { layoutById, samples } from '../data/layouts'
import PhotoStrip, { Photo } from './PhotoStrip'

export const tabs = ['Frames', 'Filters', 'Colors', 'Stickers', 'Text', 'Adjustments']
const miniature = { ...layoutById('duo'), id: 'miniature' }

export function Slider({ label, value, min, max, change, unit = '' }) {
  return <label className="slider"><span>{label}<span aria-hidden="true">{value}{unit}</span></span>
    <input type="range" min={min} max={max} value={value} onChange={event => change(Number(event.target.value))} />
  </label>
}

export default function EditorTools({ tab, session, update, shotIndex, setShotIndex, selectedId, setSelectedId }) {
  const [category, setCategory] = useState('All')
  const activeShot = session.shots[shotIndex ?? 0]
  const filterIsMixed = shotIndex === null && session.shots.some(shot => shot.filter !== activeShot.filter)
  const frame = frameById(session.frameId)
  const activeSticker = session.stickers.find(sticker => sticker.id === selectedId)
  const setText = values => update(previous => ({ text: { ...previous.text, ...values } }))
  const setColor = (key, value) => update(previous => ({ colors: { ...previous.colors, [key]: value } }))
  const setShot = values => update(previous => ({
    shots: previous.shots.map((shot, index) => shotIndex === null || index === shotIndex ? { ...shot, ...values } : shot),
  }))
  const setSticker = values => update(previous => ({
    stickers: previous.stickers.map(sticker => sticker.id === selectedId ? { ...sticker, ...values } : sticker),
  }))

  function addSticker(symbol, name) {
    const id = crypto.randomUUID()
    setSelectedId(id)
    update(previous => ({
      stickers: [...previous.stickers, { id, symbol, name, x: 72, y: 86, size: 30, rotation: -10 }],
    }))
  }

  if (tab === 'Frames') return <>
    <div className="chips" role="group" aria-label="Frame categories">
      {categories.map(item => <button key={item} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
    </div>
    <div className="tool-grid">
      {frames.filter(item => category === 'All' || item.category === category).map(item => {
        const compatible = !item.layouts || item.layouts.includes(session.layoutId)
        return <button className="tool-tile" key={item.id} aria-pressed={session.frameId === item.id} disabled={!compatible}
          title={compatible ? item.name : 'Available for vertical strip layouts'}
          onClick={() => update(previous => ({ frameId: item.id, colors: { ...previous.colors, background: '' } }))}>
          <span className="frame-thumb" aria-hidden="true"><PhotoStrip layout={miniature} shots={samples} frameId={item.id} />
            {session.frameId === item.id && <span className="tile-check"><Check size={13} /></span>}
          </span>
          {item.name}
        </button>
      })}
    </div>
  </>

  if (tab === 'Filters') return <>
    <label className="field">Apply to <select value={shotIndex ?? 'all'}
      onChange={event => setShotIndex(event.target.value === 'all' ? null : Number(event.target.value))}>
      <option value="all">All photos</option>
      {session.shots.map((_, index) => <option key={index} value={index}>Shot {index + 1}</option>)}
    </select></label>
    {filterIsMixed && <p className="muted tool-note">These shots use different filters. Choose a preset to match them.</p>}
    <Slider label="Intensity" min={0} max={100} value={activeShot.intensity} unit="%" change={intensity => setShot({ intensity })} />
    <div className="tool-grid filter-grid">
      {filters.map(filter => <button key={filter.id} className="tool-tile" aria-pressed={!filterIsMixed && activeShot.filter === filter.id}
        onClick={() => setShot({ filter: filter.id })}>
        <Photo shot={{ ...samples[0], filter: filter.id }} />{filter.name}
      </button>)}
    </div>
    <button className="button button-outline" onClick={() => setShot({ filter: 'original', intensity: 100 })}>Reset filter</button>
  </>

  if (tab === 'Colors') return <>
    <label className="field color-label">Frame background<input type="color" value={session.colors.background || frame.background}
      onChange={event => setColor('background', event.target.value)} /></label>
    <div className="swatches" role="group" aria-label="Frame presets">
      {palette.map(color => <button key={color} aria-label={'Frame color ' + color} aria-pressed={(session.colors.background || frame.background) === color}
        style={{ background: color }} onClick={() => setColor('background', color)} />)}
    </div>
    <label className="field color-label">Photo border<input type="color" value={session.colors.border}
      onChange={event => update(previous => ({
        colors: { ...previous.colors, border: event.target.value },
        adjustments: { ...previous.adjustments, border: previous.adjustments.border || 2 },
      }))} /></label>
    <button className="button button-outline" onClick={() => setColor('background', '')}>Use frame background</button>
  </>

  if (tab === 'Stickers') return <>
    <div className="sticker-picker" role="group" aria-label="Add sticker">
      {stickers.map(([symbol, name]) => <button key={name} aria-label={'Add ' + name} title={name} onClick={() => addSticker(symbol, name)}>{symbol}</button>)}
    </div>
    {session.stickers.length > 0 && <label className="field">Sticker
      <select value={activeSticker?.id ?? ''} onChange={event => setSelectedId(event.target.value)}>
        <option value="">Select a sticker</option>
        {session.stickers.map((sticker, index) => <option value={sticker.id} key={sticker.id}>{index + 1}. {sticker.name}</option>)}
      </select></label>}
    {activeSticker && <>
      <Slider label="Size" min={14} max={65} value={activeSticker.size} change={size => setSticker({ size })} unit="px" />
      <Slider label="Rotation" min={-180} max={180} value={activeSticker.rotation} change={rotation => setSticker({ rotation })} unit="°" />
      <Slider label="Horizontal position" min={4} max={96} value={activeSticker.x} change={x => setSticker({ x })} unit="%" />
      <Slider label="Vertical position" min={4} max={96} value={activeSticker.y} change={y => setSticker({ y })} unit="%" />
      <button className="button button-outline" onClick={() => {
        update(previous => ({ stickers: previous.stickers.filter(sticker => sticker.id !== selectedId) }))
        setSelectedId(null)
      }}>Remove sticker</button>
    </>}
  </>

  if (tab === 'Text') return <>
    <label className="field">Strip title<input value={session.text.title} maxLength={40} onChange={event => setText({ title: event.target.value })} /></label>
    <label className="field">Message<input value={session.text.message} maxLength={100} onChange={event => setText({ message: event.target.value })} /></label>
    <label className="field">Font<select value={session.text.font} onChange={event => setText({ font: event.target.value })}>
      {fonts.map(font => <option key={font}>{font}</option>)}
    </select></label>
    <Slider label="Text size" min={9} max={27} value={session.text.size} change={size => setText({ size })} unit="px" />
    <label className="field color-label">Text color<input type="color" value={session.text.color || frame.ink} onChange={event => setText({ color: event.target.value })} /></label>
    <label className="check-label"><input type="checkbox" checked={session.text.date} onChange={event => setText({ date: event.target.checked })} /> Add date stamp</label>
  </>

  return <>
    {adjustments.map(([key, label, min, max]) => <Slider key={key} label={label} min={min} max={max}
      value={session.adjustments[key]} unit={['spacing', 'border'].includes(key) ? 'px' : '%'}
      change={value => update(previous => ({ adjustments: { ...previous.adjustments, [key]: value } }))} />)}
    <button className="button button-outline" onClick={() => update({ adjustments: defaultAdjustments })}>Reset adjustments</button>
  </>
}
