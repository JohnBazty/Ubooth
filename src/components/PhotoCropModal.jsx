import { Check, Crop, LocateFixed, Minus, Plus, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import Cropper from 'react-easy-crop'
import './PhotoCropModal.css'

async function cropImageToDataUrl(src, area) {
  const image = new Image()
  image.src = src
  await image.decode()
  const maxEdge = 1600
  const scale = Math.min(1, maxEdge / Math.max(area.width, area.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(area.width * scale))
  canvas.height = Math.max(1, Math.round(area.height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser could not crop the photo.')
  ctx.drawImage(
    image,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    canvas.width,
    canvas.height,
  )
  return canvas.toDataURL('image/jpeg', 0.92)
}

export default function PhotoCropModal({ item, aspect, onCancel, onSkipAll, onApply }) {
  const [crop, setCrop] = useState(() => item.initialCrop ?? { x: 0, y: 0 })
  const [zoom, setZoom] = useState(() => item.initialZoom ?? 1)
  const [croppedPixels, setCroppedPixels] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setCrop(item.initialCrop ?? { x: 0, y: 0 })
    setZoom(item.initialZoom ?? 1)
    setCroppedPixels(null)
    setError('')
  }, [item.src, item.slotIndex])

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [])

  const handleComplete = useCallback((_area, areaPixels) => {
    setCroppedPixels(areaPixels)
  }, [])

  function adjustZoom(delta) {
    setZoom(current => Math.min(3, Math.max(1, Number((current + delta).toFixed(2)))))
  }

  function centerPhoto() {
    setCrop({ x: 0, y: 0 })
    setZoom(1)
  }

  async function applyCrop() {
    if (!croppedPixels || saving) return
    setSaving(true)
    setError('')
    try {
      const dataUrl = await cropImageToDataUrl(item.src, croppedPixels)
      onApply({ dataUrl, crop, zoom })
    } catch {
      setError('Could not crop this photo. Try again.')
    } finally {
      setSaving(false)
    }
  }

  const remaining = item.total - item.step
  const subtitle = item.total > 1
    ? 'Photo ' + item.step + ' of ' + item.total + ' · Shot ' + (item.slotIndex + 1)
    : 'Shot ' + (item.slotIndex + 1)

  return <div className="crop-modal" role="dialog" aria-modal="true" aria-label="Align and zoom uploaded photo"
    onKeyDown={event => { if (event.key === 'Escape' && !saving) onCancel() }}>
    <header className="crop-modal-head">
      <div className="crop-modal-title">
        <span className="crop-modal-badge"><Crop size={14} strokeWidth={2.1} aria-hidden="true" /> {subtitle}</span>
        <p>Drag to align · Pinch or slide to zoom</p>
      </div>
      <button type="button" className="crop-modal-close" aria-label="Cancel align" disabled={saving} onClick={onCancel}>
        <X size={18} strokeWidth={2.2} aria-hidden="true" />
      </button>
    </header>

    <div className="crop-modal-stage">
      <Cropper
        image={item.src}
        crop={crop}
        zoom={zoom}
        minZoom={1}
        maxZoom={3}
        aspect={aspect}
        showGrid
        onCropChange={setCrop}
        onZoomChange={setZoom}
        onCropComplete={handleComplete}
      />
    </div>

    <div className="crop-modal-foot">
      {error && <p className="crop-modal-error" role="alert">{error}</p>}

      <div className="crop-zoom-row">
        <button type="button" className="crop-zoom-step" aria-label="Zoom out"
          disabled={zoom <= 1 || saving} onClick={() => adjustZoom(-0.2)}>
          <Minus size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <input className="crop-zoom-slider" type="range" min={1} max={3} step={0.05}
          value={zoom} aria-label="Zoom photo"
          aria-valuetext={Math.round(zoom * 100) + '%'}
          onChange={event => setZoom(Number(event.target.value))} />
        <button type="button" className="crop-zoom-step" aria-label="Zoom in"
          disabled={zoom >= 3 || saving} onClick={() => adjustZoom(0.2)}>
          <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <span className="crop-zoom-value" aria-hidden="true">{zoom.toFixed(1)}×</span>
      </div>

      <div className="crop-modal-actions">
        <button type="button" className="button crop-btn-ghost" disabled={saving} onClick={centerPhoto}>
          <LocateFixed size={16} strokeWidth={2} aria-hidden="true" /> Center
        </button>
        {onSkipAll && remaining > 0 && <button type="button" className="button crop-btn-ghost" disabled={saving} onClick={onSkipAll}>
          Use all as-is
        </button>}
        <button type="button" className="button button-primary crop-btn-apply" disabled={!croppedPixels || saving} onClick={applyCrop}>
          <Check size={17} strokeWidth={2.4} aria-hidden="true" />
          {saving ? 'Applying…' : remaining > 0 ? 'Apply & next' : 'Apply'}
        </button>
      </div>
    </div>
  </div>
}
