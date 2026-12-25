import { Download, Printer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { encodeStrip, renderStrip } from '../utils/renderStrip'
import './StripExports.css'

export default function StripExports({ previewRef, frameId, layout, backdrop, format = 'fit' }) {
  const [files, setFiles] = useState(null)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const backdropKey = (backdrop ? backdrop.id + ':' + (backdrop.color ?? '') : 'none') + ':' + format

  useEffect(() => {
    const strip = previewRef.current?.querySelector('.strip')
    if (!strip) return
    let revision = 0
    let timer
    let urls = []
    let size = ''

    function revoke() {
      urls.forEach(url => URL.revokeObjectURL(url))
      urls = []
    }

    async function prepare(version) {
      try {
        const canvas = await renderStrip(strip, frameId, backdrop, format)
        const blobs = await Promise.all([encodeStrip(canvas, 'image/png'), encodeStrip(canvas, 'image/jpeg')])
        canvas.width = canvas.height = 1
        if (version !== revision) return
        const [png, jpg] = blobs.map(blob => URL.createObjectURL(blob))
        urls = [png, jpg]
        const printImage = new Image()
        printImage.src = png
        await printImage.decode()
        if (version === revision) setFiles({ png, jpg })
      } catch {
        if (version === revision) {
          revoke()
          setError(true)
        }
      }
    }

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      const nextSize = width + ':' + height
      if (!width || !height || size === nextSize) return
      size = nextSize
      window.clearTimeout(timer)
      setFiles(null)
      setError(false)
      revoke()
      const version = ++revision
      timer = window.setTimeout(() => prepare(version), 120)
    })
    observer.observe(strip)
    return () => {
      revision += 1
      window.clearTimeout(timer)
      observer.disconnect()
      revoke()
    }
  }, [previewRef, frameId, backdropKey, retry])

  const formatSuffix = backdrop && backdrop.type !== 'none' && format !== 'fit'
    ? (format === 'portrait' ? '-story' : '-landscape')
    : ''
  const filename = 'pose-and-cons-' + layout.id + formatSuffix
  const printWidth = layout.columns > 1 || layout.count === 1 ? '4in' : '2in'

  return <div className="export-panel">
    <h2>Download or print</h2>
    <p className="muted">PNG for crisp sharing, JPG for smaller files, or print at strip size.</p>
    <div className="actions export-actions">
      {files ? <>
        <a className="button button-primary" href={files.png} download={filename + '.png'}><Download size={16} strokeWidth={1.85} aria-hidden="true" /> Download PNG</a>
        <a className="button button-outline" href={files.jpg} download={filename + '.jpg'}><Download size={16} strokeWidth={1.85} aria-hidden="true" /> Download JPG</a>
      </> : <>
        <button type="button" className="button button-primary" disabled><Download size={16} strokeWidth={1.85} aria-hidden="true" /> Download PNG</button>
        <button type="button" className="button button-outline" disabled><Download size={16} strokeWidth={1.85} aria-hidden="true" /> Download JPG</button>
      </>}
      <button className="button button-outline" type="button" disabled={!files} onClick={() => window.print()}>
        <Printer size={16} strokeWidth={1.85} aria-hidden="true" /> Print strip
      </button>
    </div>
    <p role="status" hidden={Boolean(files || error)}>Preparing your photo strip…</p>
    <p className="error" role="alert" hidden={!error}>The strip could not be prepared. Try again.</p>
    {error && <button type="button" className="button button-outline" onClick={() => setRetry(value => value + 1)}>Retry export</button>}
    {files && createPortal(
      <section className="strip-print-sheet" aria-label="Printable photo strip">
        <img src={files.png} alt="Finished photo strip" style={{ '--print-width': printWidth }} />
      </section>,
      document.body,
    )}
  </div>
}
