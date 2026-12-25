import { Aperture, ArrowRight, Camera, Check, FlipHorizontal2, Images, Maximize2, Minimize2, RotateCcw, SwitchCamera, Timer, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useSession } from '../context/PhotoBoothContext'
import { layoutById, samples } from '../data/layouts'
import { filters, photoFilter } from '../data/filters'
import { Photo } from '../components/PhotoStrip'
import FlowHeader from '../components/FlowHeader'
import useBoothCamera from '../hooks/useBoothCamera'
import './booth.css'

const delays = [3, 5, 10]
const quickFilters = filters.filter(({ id }) => [
  'original', 'warm-film', 'soft-film', 'black-and-white', 'dreamy',
  'direct-flash', 'golden-hour', 'pink-tone', 'disposable-camera',
].includes(id))

export default function BoothPage() {
  const { session, update } = useSession()
  const { state } = useLocation()
  const layout = layoutById(session.layoutId)
  const { camera, shots } = session
  const [capture, setCapture] = useState(null)
  const [expanded, setExpanded] = useState(() => Boolean(state?.autoCamera))
  const [flashing, setFlashing] = useState(false)
  const [autoMode, setAutoMode] = useState(true)
  const [justCaptured, setJustCaptured] = useState(null)
  const [lastShot, setLastShot] = useState(null)
  const [announcement, setAnnouncement] = useState('')
  const [captureError, setCaptureError] = useState('')
  const liveCamera = useBoothCamera()
  const actionRef = useRef(null)
  const viewfinderRef = useRef(null)
  const focusAfterCapture = useRef(null)
  const startedAutoCamera = useRef(false)
  const complete = shots.length === layout?.count
  const capturing = Boolean(capture)
  const live = liveCamera.status === 'ready'
  const connecting = ['requesting', 'starting'].includes(liveCamera.status)
  const cameraBusy = capturing || connecting
  const showModal = expanded
  const nextIndex = capture?.index ?? shots.length
  const preview = capture?.photo?.src ? capture.photo : (complete
    ? shots[lastShot] ?? shots.at(-1)
    : { ...samples[(nextIndex + camera.angle) % samples.length], ...camera })

  function finishCapture(closeAfter = false) {
    if (document.activeElement === actionRef.current) {
      focusAfterCapture.current = capture?.retakeButton ?? 'action'
    }
    setCapture(null)
    if (closeAfter) setExpanded(false)
  }

  useEffect(() => {
    if (!showModal) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [showModal])

  useEffect(() => {
    if (!state?.autoCamera || startedAutoCamera.current || !layout || session.mode === 'upload') return
    startedAutoCamera.current = true
    liveCamera.start()
  }, [state?.autoCamera, layout, session.mode])

  useEffect(() => {
    if (!justCaptured) return
    const timer = window.setTimeout(() => setJustCaptured(null), 950)
    return () => window.clearTimeout(timer)
  }, [justCaptured])

  useEffect(() => {
    if (!capture) return
    if (capture.live && !live) {
      setCaptureError('The camera stopped. Reconnect it or capture using sample photos.')
      finishCapture(true)
      return
    }
    const timer = window.setTimeout(() => {
      if (capture.remaining > 1) {
        setCapture({ ...capture, remaining: capture.remaining - 1 })
      } else {
        try {
          const photo = capture.live ? { ...capture.photo, src: liveCamera.readFrame() } : capture.photo
          update(previous => {
            const next = [...previous.shots]
            next[capture.index] = photo
            return { shots: next }
          })
          setLastShot(capture.index)
          setJustCaptured(photo.src)
          setAnnouncement('Shot ' + (capture.index + 1) + (capture.retakeButton ? ' replaced.' : ' captured.'))
          setFlashing(true)
          window.setTimeout(() => setFlashing(false), 260)

          const isRetake = Boolean(capture.retakeButton)
          const nextShotIndex = capture.index + 1
          const finishedAll = isRetake || nextShotIndex >= layout.count
          if (!finishedAll && capture.live && autoMode) {
            setCapture({
              index: nextShotIndex,
              retakeButton: null,
              remaining: camera.delay,
              live: true,
              autoClose: capture.autoClose,
              photo: { intensity: 100, mirrored: camera.mirrored, filter: camera.filter },
            })
          } else {
            finishCapture(finishedAll && capture.autoClose)
          }
        } catch (failure) {
          setCaptureError(failure.message)
          finishCapture(false)
        }
      }
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [capture, live, autoMode]) // The countdown uses the settings saved with this shot.

  useEffect(() => {
    if (capturing) {
      actionRef.current?.focus({ preventScroll: true })
    } else if (focusAfterCapture.current) {
      const target = focusAfterCapture.current === 'action' ? actionRef.current : focusAfterCapture.current
      target?.focus()
      focusAfterCapture.current = null
    }
  }, [capturing])

  if (!layout) return <Navigate to="/layouts" replace />
  if (session.mode === 'upload') return <Navigate to="/editor" replace />

  function startCapture(index, retakeButton = null) {
    const previousPose = samples.findIndex(sample => sample.src === shots[index]?.src)
    let photo = samples[(index + camera.angle) % samples.length]
    if (retakeButton) {
      const nextPose = (previousPose + 1) % samples.length
      const candidates = [...samples.slice(nextPose), ...samples.slice(0, nextPose)]
      photo = candidates.find(sample => !shots.some(shot => shot.src === sample.src)) ?? candidates[0]
    }
    setAnnouncement('')
    setCaptureError('')
    const autoClose = false
    if (!expanded) setExpanded(true)
    else viewfinderRef.current?.scrollIntoView({ behavior: 'instant', block: 'nearest' })
    setCapture({ index, retakeButton, remaining: camera.delay, live, autoClose, photo: {
      ...(live ? { intensity: 100 } : photo), mirrored: camera.mirrored, filter: camera.filter,
    } })
  }

  function cancelCapture() {
    setAnnouncement('Countdown canceled.')
    finishCapture(false)
  }

  function cycleTimer() {
    const next = delays[(delays.indexOf(camera.delay) + 1) % delays.length]
    setCamera({ delay: next })
  }

  const setCamera = values => update(previous => ({ camera: { ...previous.camera, ...values } }))
  const shotStatus = complete && !capturing ? 'All shots captured' : 'Shot ' + (nextIndex + 1) + ' of ' + layout.count
  const cameraLabel = live ? 'Live' : connecting ? 'Opening…' : 'Sample camera'
  const videoLook = capture?.live ? capture.photo : { ...camera, intensity: 100 }

  return <main className="wrap flow-page booth-page" id="main" onKeyDown={event => {
    if (event.key === 'Escape') {
      if (capturing) cancelCapture()
      else if (showModal) setExpanded(false)
    }
  }}>
    <FlowHeader step="Capture" back="/layouts" backLabel="Layouts" title="Strike a pose."
      description={layout.name + ' · ' + layout.count + (layout.count === 1 ? ' photo' : ' photos')} />

    <div className="booth-workspace">
      <section className="booth-camera" aria-label="Camera and settings">
        <div ref={viewfinderRef} className={'booth-viewfinder' + (live ? ' is-live' : '') + (showModal ? ' is-expanded' : '')}
          role={showModal ? 'dialog' : undefined} aria-modal={showModal ? 'true' : undefined}
          aria-label={showModal ? 'Live camera booth' : undefined}>
          {!live && <Photo shot={preview} alt={complete && !capturing ? 'Captured photo preview' : 'Sample camera preview'} />}
          <video ref={liveCamera.videoRef} autoPlay muted playsInline className="booth-live-video"
            aria-label="Live camera preview" aria-hidden={!live} data-live={live}
            style={{ filter: photoFilter(videoLook), scale: videoLook.mirrored ? '-1 1' : undefined }} />

          {showModal && <div className="booth-frame-guide" style={{ '--guide-ratio': layout.ratio }} aria-hidden="true">
            <span className="booth-corner tl" />
            <span className="booth-corner tr" />
            <span className="booth-corner bl" />
            <span className="booth-corner br" />
          </div>}

          <div className="booth-viewfinder-meta">
            <div className="booth-meta-left">
              <span className="booth-meta-pill">{live && <span className="booth-live-dot" aria-hidden="true" />}{cameraLabel}</span>
              {showModal && <button type="button" className="booth-meta-btn" disabled={capturing}
                onClick={() => {
                  setCaptureError('')
                  if (live || connecting) liveCamera.stop()
                  else liveCamera.start()
                }}>
                {live || connecting ? <><Images size={13} strokeWidth={2} aria-hidden="true" /> Sample</> : <><Camera size={13} strokeWidth={2} aria-hidden="true" /> Camera</>}
              </button>}
              {showModal && <button type="button" className="booth-meta-btn" disabled={cameraBusy}
                onClick={cycleTimer} aria-label={'Timer ' + camera.delay + ' seconds. Tap to change.'}>
                <Timer size={14} strokeWidth={2} aria-hidden="true" />{camera.delay}s
              </button>}
              {showModal && layout.count > 1 && <button type="button" className="booth-meta-btn" disabled={cameraBusy}
                aria-pressed={autoMode} onClick={() => setAutoMode(value => !value)}>
                Auto {autoMode ? 'on' : 'off'}
              </button>}
            </div>

            <div className="booth-meta-right">
              <span className="booth-meta-pill">{shotStatus}</span>
              <button type="button" className="booth-expand-btn"
                aria-label={showModal ? 'Close fullscreen camera' : 'Open fullscreen camera'}
                onClick={() => setExpanded(value => !value)}>
                {showModal ? <Minimize2 size={16} strokeWidth={2} aria-hidden="true" /> : <Maximize2 size={16} strokeWidth={2} aria-hidden="true" />}
              </button>
            </div>
          </div>

          {showModal && layout.count > 1 && <div className="booth-modal-strip" aria-label="Captured shots progress">
            {Array.from({ length: layout.count }, (_, index) => {
              const shot = shots[index]
              const isCurrent = index === nextIndex && !complete
              if (shot) {
                return <button type="button" key={index} className="booth-strip-slot is-filled"
                  aria-label={'Retake shot ' + (index + 1)} disabled={cameraBusy}
                  onClick={() => startCapture(index)}>
                  <img src={shot.src} alt="" style={{ scale: shot.mirrored ? '-1 1' : undefined }} />
                </button>
              }
              return <span key={index} className={'booth-strip-slot' + (isCurrent ? ' is-next' : '')}>
                {index + 1}
              </span>
            })}
          </div>}

          {showModal && (liveCamera.error || captureError) && <p className="booth-modal-error" role="alert">
            {liveCamera.error || captureError}
          </p>}

          {justCaptured && showModal && <div className="booth-snap-toast" aria-hidden="true">
            <img src={justCaptured} alt="" style={{ scale: videoLook.mirrored ? '-1 1' : undefined }} />
            <span><Check size={14} strokeWidth={2.5} /> Saved</span>
          </div>}

          {capturing && <div className="booth-countdown" aria-hidden="true">
            <span>{capture.remaining}</span>
            <p>{capture.retakeButton ? 'Retaking shot ' + (capture.index + 1) : 'Shot ' + (capture.index + 1) + ' of ' + layout.count}</p>
          </div>}

          {flashing && <div className="booth-flash" aria-hidden="true" />}

          {showModal && <div className="booth-modal-bottom">
            <div className="booth-filter-rail" role="group" aria-label="Quick camera filters">
              {quickFilters.map(filter => <button type="button" key={filter.id}
                className="booth-filter-chip" disabled={cameraBusy}
                aria-pressed={camera.filter === filter.id}
                onClick={() => setCamera({ filter: filter.id })}>
                {filter.name}
              </button>)}
            </div>

            <div className="booth-modal-controls">
              <button type="button" className="booth-modal-icon-btn" disabled={cameraBusy} aria-pressed={camera.mirrored}
                aria-label="Mirror camera" onClick={() => setCamera({ mirrored: !camera.mirrored })}>
                <FlipHorizontal2 size={19} strokeWidth={1.85} aria-hidden="true" />
                <span>Mirror</span>
              </button>

              {complete && !capturing
                ? <Link className="button button-primary booth-modal-done" to="/editor" onClick={() => setExpanded(false)}>
                    Customize strip <ArrowRight size={17} strokeWidth={2} aria-hidden="true" />
                  </Link>
                : <button type="button" className={'booth-shutter-ring' + (capturing ? ' is-counting' : '')}
                    aria-label={capturing ? 'Cancel countdown' : 'Take photo ' + (shots.length + 1)}
                    onClick={capturing ? cancelCapture : () => startCapture(shots.length)}>
                    <span className="booth-shutter-inner">
                      {capturing ? <X size={24} strokeWidth={2.5} aria-hidden="true" /> : <Aperture size={24} strokeWidth={2} aria-hidden="true" />}
                    </span>
                  </button>}

              <button type="button" className="booth-modal-icon-btn" disabled={cameraBusy || (live ? !liveCamera.canSwitch : complete)}
                aria-label={live ? 'Switch camera' : 'Switch pose'}
                onClick={() => live ? liveCamera.switchCamera() : setCamera({ angle: (camera.angle + 1) % samples.length })}>
                <SwitchCamera size={19} strokeWidth={1.85} aria-hidden="true" />
                <span>{live ? 'Flip' : 'Pose'}</span>
              </button>
            </div>
          </div>}

          <p className="sr-only" role="status" aria-atomic="true">
            {capturing ? 'Taking shot ' + (capture.index + 1) + ' in ' + capture.remaining + ' seconds.' : announcement}
          </p>
        </div>

        <div className="booth-camera-source">
          <button type="button" className="button button-outline" disabled={capturing}
            onClick={() => {
              setCaptureError('')
              if (live || connecting) liveCamera.stop()
              else liveCamera.start()
            }}>
            {live || connecting
              ? <><Images size={16} strokeWidth={1.85} aria-hidden="true" /> Switch to sample photos</>
              : <><Camera size={16} strokeWidth={1.85} aria-hidden="true" /> {liveCamera.error ? 'Retry camera' : 'Turn on camera'}</>}
          </button>
          {live && <button type="button" className="button button-primary" onClick={() => setExpanded(true)}>
            <Maximize2 size={16} strokeWidth={1.85} aria-hidden="true" /> Open full camera
          </button>}
          <p>{live ? 'Camera photos stay in this browser.' : connecting ? 'Allow camera access in your browser.' : 'Try the booth with your camera or sample photos.'}</p>
        </div>
        <p className="booth-camera-error" role="alert" hidden={!(liveCamera.error || captureError)}>{liveCamera.error || captureError}</p>

        <div className="booth-controls" aria-label="Camera settings" role="group">
          <fieldset className="booth-timer" disabled={cameraBusy}>
            <legend>Timer</legend>
            <div className="booth-timer-options">
              {delays.map(seconds => <label key={seconds}>
                <input type="radio" name="booth-timer" value={seconds} checked={camera.delay === seconds}
                  onChange={() => setCamera({ delay: seconds })} />
                <span>{seconds} sec</span>
              </label>)}
            </div>
          </fieldset>
          <label className="booth-filter">Filter
            <select value={camera.filter} disabled={cameraBusy} onChange={event => setCamera({ filter: event.target.value })}>
              {filters.map(filter => <option value={filter.id} key={filter.id}>{filter.name}</option>)}
            </select>
          </label>
          <div className="booth-camera-actions">
            <button type="button" className="button button-outline" disabled={cameraBusy} aria-pressed={camera.mirrored}
              onClick={() => setCamera({ mirrored: !camera.mirrored })}><FlipHorizontal2 size={18} aria-hidden="true" /> Mirror</button>
            <button type="button" className="button button-outline" disabled={cameraBusy || (live ? !liveCamera.canSwitch : complete)}
              onClick={() => live ? liveCamera.switchCamera() : setCamera({ angle: (camera.angle + 1) % samples.length })}>
              <SwitchCamera size={18} aria-hidden="true" /> {live || connecting ? 'Switch camera' : 'Switch pose'}
            </button>
          </div>
          {complete && <p className="booth-settings-note">Timer, filter, and mirror apply to your next retake.</p>}
        </div>
      </section>

      <aside className="booth-tray" aria-labelledby="booth-shots-title">
        <div className="booth-tray-header">
          <h2 id="booth-shots-title">Your shots</h2>
          <span>{shots.length} / {layout.count}</span>
        </div>
        <p>{shots.length ? 'Tap a photo to retake it.' : 'Your photos will appear here.'}</p>
        <ol className="booth-contact-sheet">
          {Array.from({ length: layout.count }, (_, index) => {
            const shot = shots[index]
            const label = 'Shot ' + (index + 1)
            return <li key={index}>
              {shot
                ? <button className="booth-thumbnail" type="button" aria-label={'Retake ' + label.toLowerCase()} disabled={cameraBusy}
                    onClick={event => startCapture(index, event.currentTarget)}>
                    <span className="booth-thumbnail-image"><Photo shot={shot} /></span>
                    <span className="booth-thumbnail-label">{label}<RotateCcw size={14} aria-hidden="true" /></span>
                  </button>
                : <div className="booth-thumbnail booth-thumbnail-empty" data-next={index === nextIndex}>
                    <span className="booth-thumbnail-image"><Camera size={20} aria-hidden="true" /></span>
                    <span className="booth-thumbnail-label">{label}<span className="sr-only">, empty</span></span>
                  </div>}
            </li>
          })}
        </ol>
      </aside>
    </div>

    <div className="booth-dock">
      <div className="booth-dock-status">
        {complete && !capturing && <Check size={17} aria-hidden="true" />}
        <span>{capturing ? shotStatus : complete ? 'Ready to edit' : shots.length + ' of ' + layout.count + ' captured'}</span>
      </div>
      {complete && !capturing
        ? <Link className="button button-primary" ref={actionRef} to="/editor">Customize strip <ArrowRight size={17} strokeWidth={1.85} aria-hidden="true" /></Link>
        : <button type="button" className={'button ' + (capturing ? 'button-outline' : 'button-primary')} ref={actionRef} disabled={connecting}
            onClick={capturing ? cancelCapture : () => startCapture(shots.length)}>
            {capturing ? <><X size={17} strokeWidth={1.85} aria-hidden="true" /> Cancel countdown</>
              : <><Aperture size={18} strokeWidth={1.85} aria-hidden="true" /> Take photo {shots.length + 1}</>}
          </button>}
    </div>
  </main>
}
