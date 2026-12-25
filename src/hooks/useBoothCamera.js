import { useEffect, useRef, useState } from 'react'

function stopTracks(stream) {
  stream?.getTracks().forEach(track => track.stop())
}

function describeError(error) {
  switch (error.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera access is blocked. Allow it in your browser settings, or use sample photos.'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'That camera is unavailable. Reconnect it or try another camera.'
    case 'NotReadableError':
    case 'AbortError':
      return 'The camera could not start. Close other apps using it and try again.'
    default:
      return 'The camera could not start. Try again or use sample photos.'
  }
}

export default function useBoothCamera() {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const request = useRef(0)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [devices, setDevices] = useState([])
  const [settings, setSettings] = useState({})

  function release() {
    const stream = streamRef.current
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    stopTracks(stream)
  }

  function stop() {
    request.current += 1
    release()
    setStatus('idle')
    setError('')
  }

  useEffect(() => {
    function pageHide() {
      request.current += 1
      release()
      setStatus('idle')
    }
    window.addEventListener('pagehide', pageHide)
    return () => {
      window.removeEventListener('pagehide', pageHide)
      request.current += 1
      release()
    }
  }, [])

  async function refreshDevices(version) {
    try {
      const inputs = await navigator.mediaDevices.enumerateDevices()
      if (request.current === version) setDevices(inputs.filter(input => input.kind === 'videoinput' && input.deviceId))
    } catch {
      // Camera capture works in browsers that limit listing devices.
    }
  }

  useEffect(() => {
    const media = navigator.mediaDevices
    function handleDeviceChange() {
      if (streamRef.current) refreshDevices(request.current)
    }
    media?.addEventListener?.('devicechange', handleDeviceChange)
    return () => media?.removeEventListener?.('devicechange', handleDeviceChange)
  }, [])

  async function start(source = {}) {
    const media = navigator.mediaDevices
    if (!media?.getUserMedia) {
      setError(window.isSecureContext
        ? 'This browser does not support camera capture. Use sample photos or try another browser.'
        : 'Open the booth over HTTPS or on localhost to use your camera.')
      setStatus('error')
      return
    }

    const version = ++request.current
    release()
    setError('')
    setStatus('requesting')
    try {
      const stream = await media.getUserMedia({
        audio: false,
        video: { width: { ideal: 1280 }, height: { ideal: 960 },
          ...(Object.keys(source).length ? source : { facingMode: { ideal: 'user' } }) },
      })
      const video = videoRef.current
      if (request.current !== version || !video) {
        stopTracks(stream)
        return
      }

      streamRef.current = stream
      const track = stream.getVideoTracks()[0]
      if (!track || track.readyState !== 'live') throw new Error('Camera track unavailable')
      setSettings(track.getSettings())
      setStatus('starting')
      track.addEventListener('ended', () => {
        if (streamRef.current !== stream) return
        release()
        setStatus('error')
        setError('The camera disconnected. Reconnect it or use sample photos.')
      }, { once: true })
      video.srcObject = stream
      await video.play()
      if (request.current !== version || streamRef.current !== stream) return
      setStatus('ready')
      refreshDevices(version)
    } catch (failure) {
      if (request.current !== version) return
      release()
      setStatus('error')
      setError(describeError(failure))
    }
  }

  function readFrame() {
    const video = videoRef.current
    const track = streamRef.current?.getVideoTracks()[0]
    if (!track || track.readyState !== 'live' || !video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      throw new Error('The camera stopped before the photo was taken. Try the shot again.')
    }
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight))
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale))
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('This browser could not save the camera frame. Try another browser or use sample photos.')
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    const src = canvas.toDataURL('image/jpeg', .9)
    if (src === 'data:,') throw new Error('The photo could not be saved. Try the shot again.')
    return src
  }

  const alternate = devices.some(device => device.deviceId !== settings.deviceId) && devices.length > 1
  const alternateFacing = !devices.length && ['user', 'environment'].includes(settings.facingMode)
  function switchCamera() {
    if (alternate) {
      const index = devices.findIndex(device => device.deviceId === settings.deviceId)
      start({ deviceId: { exact: devices[(index + 1) % devices.length].deviceId } })
    } else if (alternateFacing) {
      start({ facingMode: { exact: settings.facingMode === 'user' ? 'environment' : 'user' } })
    }
  }

  return { videoRef, status, error, start, stop, readFrame, switchCamera, canSwitch: alternate || alternateFacing }
}
