import { Aperture, ArrowRight, Camera, Check, Crop, FlipHorizontal2, RotateCcw, SwitchCamera, Timer, Trash2, Upload, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useSession } from '../context/PhotoBoothContext'
import { layoutById, samples } from '../data/layouts'
import { filters, photoFilter } from '../data/filters'
import { Photo } from '../components/PhotoStrip'
import FlowHeader from '../components/FlowHeader'
import PhotoCropModal from '../components/PhotoCropModal'
import useBoothCamera from '../hooks/useBoothCamera'
import './booth.css'

const delays = [3, 5, 10]

function parseAspect(ratio) {
  const parts = String(ratio).split('/').map(Number)
  return parts.length === 2 && parts[1] ? parts[0] / parts[1] : (parts[0] || 1)
}

export default function BoothPage() {
  const { session, update } = useSession()
  const layout = layoutById(session.layoutId)
  const { camera, shots } = session
  const [capture, setCapture] = useState(null)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [flashing, setFlashing] = useState(false)
  const [autoMode, setAutoMode] = useState(true)
  const [justCaptured, setJustCaptured] = useState(null)
  const [announcement, setAnnouncement] = useState('')
  const [captureError, setCaptureError] = useState('')
  const liveCamera = useBoothCamera()
  const fileInputRef = useRef(null)
  const replaceInputRef = useRef(null)
  const replaceSlotRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [cropQueue, setCropQueue] = useState([])
  const filledCount = shots.filter(Boolean).length
  const complete = Boolean(layout) && filledCount === layout.count
  const capturing = Boolean(capture)
  const live = liveCamera.status === 'ready'
  const connecting = ['requesting', 'starting'].includes(liveCamera.status)
  const cameraBusy = capturing || connecting
  const firstEmpty = layout ? Array.from({ length: layout.count }, (_, i) => i).find(i => !shots[i]) : 0
  const activeSlot = capture?.index ?? selectedSlot ?? firstEmpty ?? 0

  useEffect(() => {
    if (!modalOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [modalOpen])

  useEffect(() => {
    if (!justCaptured) return
    const timer = window.setTimeout(() => setJustCaptured(null), 900)
    return () => window.clearTimeout(timer)
  }, [justCaptured])

  useEffect(() => {
    if (!capture) return
    if (!live) {
      setCaptureError('The camera stopped. Tap Retry camera to continue.')
      setCapture(null)
      return
    }
    const timer = window.setTimeout(() => {
      if (capture.remaining > 1) {
        setCapture({ ...capture, remaining: capture.remaining - 1 })
      } else {
        try {
          const photo = { ...capture.photo, src: liveCamera.readFrame() }
          update(previous => {
            const next = [...previous.shots]
            next[capture.index] = photo
            return { shots: next }
          })
          setJustCaptured(photo.src)
          setAnnouncement('Shot ' + (capture.index + 1) + (capture.isRetake ? ' replaced.' : ' captured.'))
          setFlashing(true)
          window.setTimeout(() => setFlashing(false), 260)

          const nextEmpty = Array.from({ length: layout.count }, (_, i) => i)
            .find(i => i !== capture.index && !shots[i])
          if (!capture.isRetake && autoMode && nextEmpty !== undefined) {
            setSelectedSlot(nextEmpty)
            setCapture({
              index: nextEmpty,
              isRetake: false,
              remaining: camera.delay,
              photo: { intensity: 100, mirrored: camera.mirrored, filter: camera.filter },
            })
          } else {
            setSelectedSlot(nextEmpty ?? null)
            setCapture(null)
          }
        } catch (failure) {
          setCaptureError(failure.message)
          setCapture(null)
        }
      }
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [capture, live, autoMode]) // Countdown uses settings saved when capture started.

  if (!layout) return <Navigate to="/layouts" replace />
  if (session.mode === 'upload') return <Navigate to="/editor" replace />

  function openCamera(slotIndex = null) {
    setCaptureError('')
    setSelectedSlot(slotIndex)
    setModalOpen(true)
    if (!live && !connecting) liveCamera.start()
  }

  function closeCamera() {
    setCapture(null)
    setModalOpen(false)
    liveCamera.stop()
  }

  function startCapture(index, isRetake = Boolean(shots[index])) {
    if (!live) {
      openCamera(index)
      return
    }
    setAnnouncement('')
    setCaptureError('')
    setSelectedSlot(index)
    setCapture({
      index,
      isRetake,
      remaining: camera.delay,
      photo: { intensity: 100, mirrored: camera.mirrored, filter: camera.filter },
    })
  }

  function handleSlotTap(index) {
    if (cameraBusy) return
    setSelectedSlot(index)
    if (shots[index]) startCapture(index, true)
  }

  function cancelCapture() {
    setAnnouncement('Countdown canceled.')
    setCapture(null)
  }

  async function handleUploadFiles(event) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!files.length) return
    setUploading(true)
    setCaptureError('')
    try {
      const converted = []
      for (const file of files) {
        const src = URL.createObjectURL(file)
        const image = new Image()
        image.src = src
        try {
          await image.decode()
          const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight))
          const canvas = document.createElement('canvas')
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
          const ctx = canvas.getContext('2d')
          if (!ctx) throw new Error('This browser could not process the uploaded photo.')
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
          const dataUrl = canvas.toDataURL('image/jpeg', 0.92)
          converted.push({ src: dataUrl, filter: camera.filter, intensity: 100, mirrored: false, uploaded: true })
        } finally {
          URL.revokeObjectURL(src)
        }
      }
      if (!converted.length) return
      const occupied = [...shots]
      let cursor = 0
      const queued = []
      for (const photo of converted) {
        const empty = Array.from({ length: layout.count }, (_, i) => i).find(i => !occupied[i])
        const target = empty ?? (cursor < layout.count ? cursor++ : -1)
        if (target >= 0) {
          occupied[target] = photo
          queued.push({
            src: photo.src,
            slotIndex: target,
            initialCrop: { x: 0, y: 0 },
            initialZoom: 1,
          })
        }
      }
      if (queued.length) {
        setCropQueue(queued.map((item, index) => ({ ...item, step: index + 1, total: queued.length })))
      }
    } catch {
      setCaptureError('Choose photos your browser can open, such as JPG, PNG, or WebP.')
    } finally {
      setUploading(false)
    }
  }

  function applyCroppedUpload({ dataUrl, crop, zoom }) {
    const current = cropQueue[0]
    if (!current) return
    update(previous => {
      const next = [...previous.shots]
      next[current.slotIndex] = {
        src: dataUrl,
        originalSrc: current.src,
        crop,
        cropZoom: zoom,
        filter: camera.filter,
        intensity: 100,
        mirrored: false,
        uploaded: true,
      }
      return { shots: next }
    })
    setAnnouncement('Shot ' + (current.slotIndex + 1) + ' aligned and added.')
    setCropQueue(previous => previous.slice(1))
  }

  function skipRemainingCrops() {
    if (!cropQueue.length) return
    const items = cropQueue
    update(previous => {
      const next = [...previous.shots]
      for (const item of items) {
        next[item.slotIndex] = {
          src: item.src,
          originalSrc: item.src,
          crop: { x: 0, y: 0 },
          cropZoom: 1,
          filter: camera.filter,
          intensity: 100,
          mirrored: false,
          uploaded: true,
        }
      }
      return { shots: next }
    })
    setAnnouncement(items.length === 1 ? 'Photo added.' : items.length + ' photos added.')
    setCropQueue([])
  }

  function openAlignForShot(index) {
    const shot = shots[index]
    if (!shot) return
    setCropQueue([{
      src: shot.originalSrc || shot.src,
      slotIndex: index,
      step: 1,
      total: 1,
      initialCrop: shot.crop ?? { x: 0, y: 0 },
      initialZoom: shot.cropZoom ?? 1,
    }])
  }

  function triggerReplaceShot(index) {
    replaceSlotRef.current = index
    replaceInputRef.current?.click()
  }

  async function handleReplaceFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    const target = replaceSlotRef.current
    if (!file || target === null || target === undefined) return
    setUploading(true)
    setCaptureError('')
    try {
      const src = URL.createObjectURL(file)
      const image = new Image()
      image.src = src
      let dataUrl
      try {
        await image.decode()
        const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('This browser could not process the uploaded photo.')
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
        dataUrl = canvas.toDataURL('image/jpeg', 0.92)
      } finally {
        URL.revokeObjectURL(src)
      }
      setCropQueue([{
        src: dataUrl,
        slotIndex: target,
        step: 1,
        total: 1,
        initialCrop: { x: 0, y: 0 },
        initialZoom: 1,
      }])
    } catch {
      setCaptureError('Choose a photo your browser can open, such as JPG, PNG, or WebP.')
    } finally {
      setUploading(false)
    }
  }

  function deleteShot(index) {
    update(previous => {
      const next = [...previous.shots]
      next[index] = undefined
      while (next.length && !next[next.length - 1]) next.pop()
      return { shots: next }
    })
    setSelectedSlot(index)
    setAnnouncement('Shot ' + (index + 1) + ' deleted.')
  }

  function cycleTimer() {
    const next = delays[(delays.indexOf(camera.delay) + 1) % delays.length]
    setCamera({ delay: next })
  }

  const setCamera = values => update(previous => ({ camera: { ...previous.camera, ...values } }))
  const shotStatus = complete && !capturing ? 'All done' : 'Shot ' + (activeSlot + 1) + ' of ' + layout.count
  const videoLook = capture?.photo ?? { ...camera, intensity: 100 }

  return <main className="wrap flow-page booth-page" id="main" onKeyDown={event => {
    if (event.key === 'Escape') {
      if (capturing) cancelCapture()
      else if (modalOpen) closeCamera()
    }
  }}>
    <FlowHeader step="Capture" back="/layouts" backLabel="Layouts" title="Strike a pose."
      description={layout.name + ' · ' + layout.count + (layout.count === 1 ? ' photo' : ' photos')} />

    <section className="booth-tray booth-tray-only" aria-labelledby="booth-shots-title">
      <div className="booth-tray-header">
        <h2 id="booth-shots-title">Your shots</h2>
        <span>{filledCount} / {layout.count}</span>
      </div>
      <p>{filledCount ? 'Tap an uploaded photo to align or zoom it, or tap camera shots to retake.' : 'Open your camera or upload photos to fill your strip.'}</p>
      <ol className="booth-contact-sheet" data-count={layout.count} style={{ '--slot-ratio': layout.ratio }}>
        {Array.from({ length: layout.count }, (_, index) => {
          const shot = shots[index]
          const label = 'Shot ' + (index + 1)
          return <li key={index}>
            {shot
              ? shot.uploaded
                ? <div className="booth-thumbnail booth-thumbnail-uploaded">
                    <button type="button" className="booth-thumb-main" aria-label={'Align or zoom ' + label.toLowerCase()}
                      onClick={() => openAlignForShot(index)}>
                      <span className="booth-thumbnail-image"><Photo shot={shot} /></span>
                      <span className="booth-thumbnail-label">{label}</span>
                    </button>
                    <div className="booth-shot-actions">
                      <button type="button" className="button button-outline booth-align-btn"
                        aria-label={'Align and zoom ' + label.toLowerCase()}
                        onClick={() => openAlignForShot(index)}>
                        <Crop size={15} strokeWidth={2} aria-hidden="true" /> Align &amp; zoom
                      </button>
                      <button type="button" className="button button-outline booth-replace-btn"
                        aria-label={'Replace ' + label.toLowerCase()}
                        disabled={uploading}
                        onClick={() => triggerReplaceShot(index)}>
                        <Upload size={14} strokeWidth={2} aria-hidden="true" /> <span>Replace</span>
                      </button>
                      <button type="button" className="button button-danger-outline booth-delete-btn"
                        aria-label={'Delete ' + label.toLowerCase()} title={'Delete ' + label.toLowerCase()}
                        onClick={() => deleteShot(index)}>
                        <Trash2 size={15} strokeWidth={1.9} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                : <button className="booth-thumbnail" type="button" aria-label={'Retake ' + label.toLowerCase()}
                    onClick={() => openCamera(index)}>
                    <span className="booth-thumbnail-image"><Photo shot={shot} /></span>
                    <span className="booth-thumbnail-label">{label}<RotateCcw size={14} aria-hidden="true" /></span>
                  </button>
              : <button className="booth-thumbnail booth-thumbnail-empty" type="button" data-next={index === activeSlot}
                  aria-label={'Take ' + label.toLowerCase()} onClick={() => openCamera(index)}>
                  <span className="booth-thumbnail-image"><Camera size={24} strokeWidth={1.75} aria-hidden="true" /></span>
                  <span className="booth-thumbnail-label">{label}</span>
                </button>}
          </li>
        })}
      </ol>
    </section>

    <p className="booth-camera-error" role="alert" hidden={!(liveCamera.error || captureError) || modalOpen}>
      {liveCamera.error || captureError}
    </p>

    <div className="booth-dock">
      <div className="booth-dock-status">
        {complete && <Check size={17} aria-hidden="true" />}
        <span>{complete ? 'Ready to edit' : filledCount + ' of ' + layout.count + ' captured'}</span>
      </div>
      <div className="booth-dock-actions">
        <input ref={fileInputRef} type="file" accept="image/*" multiple hidden
          aria-label="Upload photos" onChange={handleUploadFiles} />
        <input ref={replaceInputRef} type="file" accept="image/*" hidden
          aria-label="Replace shot photo" onChange={handleReplaceFile} />
        <button type="button" className="button button-outline" disabled={uploading}
          onClick={() => fileInputRef.current?.click()}>
          <Upload size={17} strokeWidth={1.85} aria-hidden="true" /> {uploading ? 'Uploading…' : 'Upload photo'}
        </button>
        {complete && <button type="button" className="button button-outline" onClick={() => openCamera(null)}>
          <Camera size={17} strokeWidth={1.85} aria-hidden="true" /> Open camera
        </button>}
        {complete
          ? <Link className="button button-primary" to="/editor">
              Customize strip <ArrowRight size={17} strokeWidth={1.85} aria-hidden="true" />
            </Link>
          : <button type="button" className="button button-primary" onClick={() => openCamera(firstEmpty ?? 0)}>
              <Camera size={18} strokeWidth={1.85} aria-hidden="true" /> Open camera
            </button>}
      </div>
    </div>

    {modalOpen && <div className="booth-modal" role="dialog" aria-modal="true" aria-label="Live camera booth">
      <video ref={liveCamera.videoRef} autoPlay muted playsInline className="booth-live-video"
        aria-label="Live camera preview" data-live={live}
        style={{ filter: photoFilter(videoLook), scale: videoLook.mirrored ? '-1 1' : undefined }} />

      {!live && <div className="booth-modal-placeholder">
        {connecting
          ? <p role="status">Starting camera… allow camera access in your browser.</p>
          : <>
              <Camera size={36} strokeWidth={1.6} aria-hidden="true" />
              <p role="alert">{liveCamera.error || 'Turn on your camera to start posing.'}</p>
              <button type="button" className="button button-primary" onClick={() => { setCaptureError(''); liveCamera.start() }}>
                <Camera size={17} strokeWidth={1.85} aria-hidden="true" /> {liveCamera.error ? 'Retry camera' : 'Open camera'}
              </button>
            </>}
      </div>}

      {live && <div className="booth-frame-guide" style={{ '--guide-ratio': layout.ratio }} aria-hidden="true">
        <span className="booth-corner tl" />
        <span className="booth-corner tr" />
        <span className="booth-corner bl" />
        <span className="booth-corner br" />
      </div>}

      <div className="booth-modal-top">
        <div className="booth-viewfinder-meta">
          <div className="booth-meta-left">
            <span className="booth-meta-pill">{live && <span className="booth-live-dot" aria-hidden="true" />}{live ? 'Live' : connecting ? 'Starting…' : 'Camera off'}</span>
            <button type="button" className="booth-meta-btn" disabled={cameraBusy}
              onClick={cycleTimer} aria-label={'Timer ' + camera.delay + ' seconds. Tap to change.'}>
              <Timer size={14} strokeWidth={2} aria-hidden="true" />{camera.delay}s
            </button>
            {layout.count > 1 && <button type="button" className="booth-meta-btn" disabled={cameraBusy}
              aria-pressed={autoMode} onClick={() => setAutoMode(value => !value)}>
              Auto {autoMode ? 'on' : 'off'}
            </button>}
          </div>
          <div className="booth-meta-right">
            <span className={'booth-meta-pill' + (complete && !capturing ? ' is-done' : '')}>
              {complete && !capturing && <Check size={14} strokeWidth={2.5} aria-hidden="true" />}
              {shotStatus}
            </span>
            <button type="button" className="booth-expand-btn" aria-label="Close camera" onClick={closeCamera}>
              <X size={18} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>
        </div>

        {(layout.count > 1 || shots[0]) && <div className="booth-modal-strip" role="group" aria-label="Select or retake a shot">
          {Array.from({ length: layout.count }, (_, index) => {
            const shot = shots[index]
            const isCurrent = index === activeSlot
            const singleRetake = layout.count === 1 && Boolean(shot)
            return <button type="button" key={index}
              className={'booth-strip-slot' + (shot ? ' is-filled' : '') + (isCurrent ? ' is-next' : '') + (singleRetake ? ' is-single-retake' : '')}
              disabled={cameraBusy}
              aria-pressed={isCurrent}
              aria-label={shot ? 'Retake shot ' + (index + 1) : 'Select shot ' + (index + 1)}
              onClick={() => handleSlotTap(index)}>
              {singleRetake
                ? <><img src={shot.src} alt="" style={{ scale: shot.mirrored ? '-1 1' : undefined }} />
                    <span className="booth-slot-retake-label"><RotateCcw size={13} strokeWidth={2.4} aria-hidden="true" /> Retake</span></>
                : shot
                  ? <><img src={shot.src} alt="" style={{ scale: shot.mirrored ? '-1 1' : undefined }} />
                      <span className="booth-slot-badge" aria-hidden="true"><RotateCcw size={10} strokeWidth={2.5} /></span></>
                  : index + 1}
            </button>
          })}
        </div>}

        {captureError && <p className="booth-modal-error" role="alert">{captureError}</p>}

        {justCaptured && <div className="booth-snap-toast" aria-hidden="true">
          <img src={justCaptured} alt="" style={{ scale: videoLook.mirrored ? '-1 1' : undefined }} />
          <span><Check size={14} strokeWidth={2.5} /> Saved</span>
        </div>}
      </div>

      {capturing && <div className="booth-countdown" aria-hidden="true">
        <span>{capture.remaining}</span>
        <p>{capture.isRetake ? 'Retaking shot ' + (capture.index + 1) : 'Shot ' + (capture.index + 1) + ' of ' + layout.count}</p>
      </div>}

      {flashing && <div className="booth-flash" aria-hidden="true" />}

      <div className="booth-modal-bottom">
        <div className="booth-filter-rail" role="group" aria-label="Camera filters">
          {filters.map(filter => <button type="button" key={filter.id}
            className="booth-filter-chip" disabled={cameraBusy}
            aria-pressed={camera.filter === filter.id}
            onClick={() => setCamera({ filter: filter.id })}>
            <span className="booth-filter-thumb" aria-hidden="true">
              <Photo shot={{ ...samples[0], filter: filter.id, intensity: 100 }} loading="lazy" />
            </span>
            <span className="booth-filter-name">{filter.name}</span>
          </button>)}
        </div>

        <div className="booth-modal-controls">
          {complete && !capturing
            ? <>
                <button type="button" className="button booth-modal-retake" disabled={connecting || !live}
                  onClick={() => startCapture(activeSlot, true)}>
                  <RotateCcw size={17} strokeWidth={2.1} aria-hidden="true" />
                  <span>{layout.count === 1 ? 'Retake' : 'Retake #' + (activeSlot + 1)}</span>
                </button>
                <Link className="button button-primary booth-modal-done" to="/editor" onClick={() => liveCamera.stop()}>
                  Edit strip <ArrowRight size={17} strokeWidth={2} aria-hidden="true" />
                </Link>
              </>
            : <>
                <button type="button" className="booth-modal-icon-btn" disabled={cameraBusy} aria-pressed={camera.mirrored}
                  aria-label="Mirror camera" onClick={() => setCamera({ mirrored: !camera.mirrored })}>
                  <FlipHorizontal2 size={19} strokeWidth={1.85} aria-hidden="true" />
                  <span>Mirror</span>
                </button>

                <button type="button" className={'booth-shutter-ring' + (capturing ? ' is-counting' : '')}
                  disabled={connecting || !live}
                  aria-label={capturing ? 'Cancel countdown' : (shots[activeSlot] ? 'Retake shot ' : 'Take shot ') + (activeSlot + 1)}
                  onClick={capturing ? cancelCapture : () => startCapture(activeSlot)}>
                  <span className="booth-shutter-inner">
                    {capturing ? <X size={24} strokeWidth={2.5} aria-hidden="true" /> : <Aperture size={24} strokeWidth={2} aria-hidden="true" />}
                  </span>
                </button>

                <button type="button" className="booth-modal-icon-btn" disabled={cameraBusy || !liveCamera.canSwitch}
                  aria-label="Switch camera" onClick={() => liveCamera.switchCamera()}>
                  <SwitchCamera size={19} strokeWidth={1.85} aria-hidden="true" />
                  <span>Flip</span>
                </button>
              </>}
        </div>
      </div>

      <p className="sr-only" role="status" aria-atomic="true">
        {capturing ? 'Taking shot ' + (capture.index + 1) + ' in ' + capture.remaining + ' seconds.' : announcement}
      </p>
    </div>}

    {cropQueue[0] && <PhotoCropModal
      item={cropQueue[0]}
      aspect={parseAspect(layout.ratio)}
      onCancel={() => setCropQueue([])}
      onSkipAll={cropQueue.length > 1 ? skipRemainingCrops : undefined}
      onApply={applyCroppedUpload}
    />}
  </main>
}
