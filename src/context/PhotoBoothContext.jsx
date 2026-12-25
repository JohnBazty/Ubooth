import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { defaultAdjustments } from '../data/filters'
import { layoutById } from '../data/layouts'
import { frameById } from '../data/frames'

const stripDateFormatter = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
const SessionContext = createContext(null)
const freshSession = () => ({
  layoutId: null, mode: 'booth', uploads: [], shots: [], frameId: 'classic-white',
  colors: { background: '', border: '#172b36' }, stickers: [], adjustments: defaultAdjustments,
  text: { title: 'little moments.', message: '', date: false, font: 'DM Sans', size: 13, color: '' },
  date: stripDateFormatter.format(new Date()),
  camera: { delay: 3, mirrored: false, angle: 0, filter: 'original' },
})

export function PhotoBoothProvider({ children }) {
  const [session, setSession] = useState(freshSession)
  const uploadUrls = useRef([])
  const uploadVersion = useRef(0)
  function update(values) {
    setSession(previous => ({ ...previous, ...(typeof values === 'function' ? values(previous) : values) }))
  }
  function reset() {
    uploadVersion.current += 1
    uploadUrls.current.forEach(url => URL.revokeObjectURL(url))
    uploadUrls.current = []
    setSession(freshSession())
  }
  function loadSaved({ photos, ...state }) {
    const shots = photos.map(({ blob, ...settings }) => ({ ...settings, src: URL.createObjectURL(blob) }))
    uploadVersion.current += 1
    uploadUrls.current.forEach(url => URL.revokeObjectURL(url))
    uploadUrls.current = shots.map(shot => shot.src)
    setSession({ ...freshSession(), ...state, mode: 'upload', shots, uploads: shots })
  }
  useEffect(() => () => {
    uploadVersion.current += 1
    uploadUrls.current.forEach(url => URL.revokeObjectURL(url))
  }, [])

  async function addUploads(files, startNew = false) {
    if (files.length > 6) return 'Select up to six photos at once.'
    const version = ++uploadVersion.current
    const checked = await Promise.all(files.map(async file => {
      const src = URL.createObjectURL(file)
      const image = new Image()
      image.src = src
      try {
        await image.decode()
        return { src, filter: 'original', intensity: 100, mirrored: false, uploaded: true }
      } catch {
        URL.revokeObjectURL(src)
        return null
      }
    }))
    const uploads = checked.filter(Boolean)
    if (version !== uploadVersion.current || uploads.length !== files.length) {
      uploads.forEach(photo => URL.revokeObjectURL(photo.src))
      return version === uploadVersion.current ? 'Choose photos your browser can open, such as JPG, PNG or WebP.' : null
    }
    uploadUrls.current.forEach(url => URL.revokeObjectURL(url))
    uploadUrls.current = uploads.map(photo => photo.src)
    update({ ...(startNew ? freshSession() : {}), mode: 'upload', savedId: null, uploads, layoutId: null, shots: [] })
    return ''
  }

  function chooseLayout(id, preferredFrameId) {
    const layout = layoutById(id)
    update(previous => {
      const frame = frameById(preferredFrameId ?? previous.frameId)
      return {
        layoutId: id,
        shots: previous.mode === 'upload' ? previous.uploads.slice(0, layout.count) : previous.shots.slice(0, layout.count),
        frameId: frame.layouts && !frame.layouts.includes(id) ? 'classic-white' : frame.id,
      }
    })
  }

  return <SessionContext.Provider value={{ session, update, reset, addUploads, chooseLayout, loadSaved }}>{children}</SessionContext.Provider>
}

export const useSession = () => useContext(SessionContext)
