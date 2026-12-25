import { frameById } from '../data/frames'
import { applyPhotoFilters } from './canvasFilters'
import { paintFrameTexture } from './frameTexture'

function boxWithin(rect, origin) {
  return { x: rect.left - origin.left, y: rect.top - origin.top, width: rect.width, height: rect.height }
}

function roundedPath(ctx, { x, y, width, height }, radius) {
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, Math.max(0, radius))
}

function drawDisposableFilm(ctx, width, height, strength) {
  if (!strength) return
  ctx.save()
  // Soft warm-flash center lift + dark edge vignette matching CSS preview.
  const cx = width / 2
  const cy = height / 2
  const radius = Math.hypot(cx, cy)
  const vignette = ctx.createRadialGradient(cx, cy, radius * 0.32, cx, cy, radius)
  vignette.addColorStop(0, 'rgba(255, 245, 224, ' + (0.06 * strength).toFixed(3) + ')')
  vignette.addColorStop(0.68, 'rgba(23, 43, 54, ' + (0.08 * strength).toFixed(3) + ')')
  vignette.addColorStop(1, 'rgba(18, 22, 24, ' + (0.42 * strength).toFixed(3) + ')')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, width, height)

  // Subtle deterministic film grain pattern (no randomness flicker between exports).
  const grain = document.createElement('canvas')
  grain.width = grain.height = 64
  const gctx = grain.getContext('2d')
  if (gctx) {
    const img = gctx.createImageData(64, 64)
    let seed = 1337
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0
      const shade = seed >>> 24
      img.data[i] = shade
      img.data[i + 1] = shade
      img.data[i + 2] = shade
      img.data[i + 3] = Math.round(22 * strength)
    }
    gctx.putImageData(img, 0, 0)
    const pattern = ctx.createPattern(grain, 'repeat')
    if (pattern) {
      ctx.globalCompositeOperation = 'overlay'
      ctx.fillStyle = pattern
      ctx.fillRect(0, 0, width, height)
    }
  }
  ctx.restore()
}

function drawPhoto(ctx, image, origin, scale) {
  const window = image.parentElement
  const border = getComputedStyle(window)
  const style = getComputedStyle(image)
  const inner = boxWithin(image.getBoundingClientRect(), origin)
  const outer = boxWithin(window.getBoundingClientRect(), origin)
  const radius = parseFloat(border.borderTopLeftRadius)
  const borderWidth = parseFloat(border.borderTopWidth)
  if (borderWidth) {
    roundedPath(ctx, outer, radius)
    ctx.fillStyle = border.borderTopColor
    ctx.fill()
  }
  if (!inner.width || !inner.height) return

  // Match object-fit: cover, object-position, and zoom before applying mirroring.
  const zoom = Math.max(1, Number(image.dataset.zoom ?? 1))
  const ratio = Math.max(inner.width / image.naturalWidth, inner.height / image.naturalHeight)
  const cropWidth = inner.width / ratio / zoom
  const cropHeight = inner.height / ratio / zoom
  const [left, top] = style.objectPosition.split(' ').map(position => parseFloat(position) / 100)
  const cropX = (image.naturalWidth - cropWidth) * left
  const cropY = (image.naturalHeight - cropHeight) * top

  ctx.save()
  roundedPath(ctx, inner, radius - borderWidth)
  ctx.clip()
  ctx.translate(inner.x, inner.y)
  if (style.scale?.startsWith('-1')) {
    ctx.translate(inner.width, 0)
    ctx.scale(-1, 1)
  }

  if ('filter' in ctx) {
    ctx.filter = style.filter
    ctx.drawImage(image, cropX, cropY, cropWidth, cropHeight, 0, 0, inner.width, inner.height)
    ctx.filter = 'none'
  } else {
    const tile = document.createElement('canvas')
    tile.width = Math.max(1, Math.round(inner.width * scale))
    tile.height = Math.max(1, Math.round(inner.height * scale))
    const pixels = tile.getContext('2d', { willReadFrequently: true })
    pixels.drawImage(image, cropX, cropY, cropWidth, cropHeight, 0, 0, tile.width, tile.height)
    applyPhotoFilters(pixels, tile.width, tile.height, style.filter)
    ctx.drawImage(tile, 0, 0, inner.width, inner.height)
    tile.width = tile.height = 1
  }

  if (image.dataset.filter === 'disposable-camera') {
    const strength = Math.max(0, Math.min(1, Number(image.dataset.intensity ?? 100) / 100))
    drawDisposableFilm(ctx, inner.width, inner.height, strength)
  }
  ctx.restore()
}

function setFont(ctx, style) {
  ctx.font = style.fontStyle + ' ' + style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
  ctx.fillStyle = style.color
  ctx.direction = style.direction
  ctx.textBaseline = 'alphabetic'
}

function lineBaseline(ctx, y, height) {
  const { fontBoundingBoxAscent, fontBoundingBoxDescent } = ctx.measureText('Ag')
  return y + (height + fontBoundingBoxAscent - fontBoundingBoxDescent) / 2
}

function drawFooterText(ctx, element, origin) {
  const content = element.firstChild
  if (!content || !content.textContent.trim()) return
  const style = getComputedStyle(element)
  roundedPath(ctx, boxWithin(element.getBoundingClientRect(), origin), parseFloat(style.borderTopLeftRadius))
  ctx.fillStyle = style.backgroundColor
  ctx.fill()

  const range = document.createRange()
  const lines = []
  let offset = 0
  const segments = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter().segment(content.textContent), part => part.segment)
    : Array.from(content.textContent)
  for (const character of segments) {
    range.setStart(content, offset)
    offset += character.length
    range.setEnd(content, offset)
    const { x, y, width, height } = boxWithin(range.getBoundingClientRect(), origin)
    if (!width) continue
    const line = lines.at(-1)
    if (line && Math.abs(line.y - y) < 2) {
      line.text += character
      line.left = Math.min(line.left, x)
      line.right = Math.max(line.right, x + width)
      line.y = Math.min(line.y, y)
      line.height = Math.max(line.height, height)
    } else {
      lines.push({ text: character, left: x, right: x + width, y, height })
    }
  }
  setFont(ctx, style)
  ctx.textAlign = 'center'
  for (const line of lines) {
    ctx.fillText(line.text.trim().replace(/\s+/g, ' '), (line.left + line.right) / 2, lineBaseline(ctx, line.y, line.height))
  }
}

function drawSticker(ctx, sticker, origin, scale) {
  const style = getComputedStyle(sticker)
  const rect = boxWithin(sticker.getBoundingClientRect(), origin)
  ctx.save()
  ctx.translate(rect.x + rect.width / 2, rect.y + rect.height / 2)
  ctx.rotate((parseFloat(style.rotate) || 0) * Math.PI / 180)
  ctx.shadowColor = '#172b36'
  ctx.shadowOffsetY = scale
  ctx.shadowBlur = scale * 2
  ctx.textAlign = 'center'
  setFont(ctx, style)
  const height = parseFloat(style.lineHeight)
  ctx.fillText(sticker.textContent, 0, lineBaseline(ctx, -sticker.offsetHeight / 2, height))
  ctx.restore()
}

function paintBackdrop(ctx, backdrop, width, height) {
  if (!backdrop || backdrop.type === 'none') return
  if (backdrop.type === 'solid') {
    ctx.fillStyle = backdrop.color
    ctx.fillRect(0, 0, width, height)
    return
  }
  if ((backdrop.type === 'gradient' || backdrop.colors?.length >= 2) && Array.isArray(backdrop.colors)) {
    const gradient = ctx.createLinearGradient(0, 0, width * 0.85, height)
    gradient.addColorStop(0, backdrop.colors[0])
    gradient.addColorStop(1, backdrop.colors[1])
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)
  } else if (backdrop.base) {
    ctx.fillStyle = backdrop.base
    ctx.fillRect(0, 0, width, height)
  }

  if (backdrop.type !== 'pattern') return
  ctx.save()
  if (backdrop.pattern === 'grid') {
    ctx.strokeStyle = backdrop.accent
    ctx.lineWidth = 1
    for (let x = 0; x <= width; x += 20) {
      ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, height); ctx.stroke()
    }
    for (let y = 0; y <= height; y += 20) {
      ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(width, y + 0.5); ctx.stroke()
    }
  } else if (backdrop.pattern === 'gingham') {
    ctx.fillStyle = backdrop.accent
    ctx.globalAlpha = 0.4
    for (let x = 0; x < width; x += 24) ctx.fillRect(x, 0, 12, height)
    for (let y = 0; y < height; y += 24) ctx.fillRect(0, y, width, 12)
  } else if (backdrop.pattern === 'dots') {
    ctx.fillStyle = backdrop.accent
    for (let y = 9; y < height; y += 18) {
      for (let x = 9; x < width; x += 18) {
        ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill()
      }
    }
  } else if (backdrop.pattern === 'sparkles') {
    ctx.fillStyle = backdrop.accent
    ctx.globalAlpha = 0.82
    for (let y = 12; y < height; y += 34) {
      for (let x = 12; x < width; x += 34) {
        ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill()
      }
    }
    ctx.fillStyle = '#ffffff'
    ctx.globalAlpha = 0.52
    for (let y = 24; y < height; y += 22) {
      for (let x = 22; x < width; x += 22) {
        ctx.beginPath(); ctx.arc(x, y, 1.0, 0, Math.PI * 2); ctx.fill()
      }
    }
  }
  ctx.restore()
}

export async function renderStrip(strip, frameId, backdrop = null, format = 'fit') {
  const images = [...strip.querySelectorAll('.strip-window > img')]
  await Promise.all([document.fonts.ready, ...images.map(image => image.decode())])

  const bounds = strip.getBoundingClientRect()
  if (!bounds.width || !bounds.height || !images.length) throw new Error('The strip preview is unavailable.')
  const hasBackdrop = Boolean(backdrop && backdrop.type !== 'none')
  const fixedSize = hasBackdrop && format === 'portrait'
    ? { width: 1080, height: 1920, maxW: 0.78, maxH: 0.80 }
    : hasBackdrop && format === 'landscape'
      ? { width: 1920, height: 1080, maxW: 0.76, maxH: 0.84 }
      : null

  const canvas = document.createElement('canvas')
  let ctx
  let stripScale
  let offsetX = 0
  let offsetY = 0
  let backdropWidth
  let backdropHeight
  let backdropScale = 1

  if (fixedSize) {
    canvas.width = fixedSize.width
    canvas.height = fixedSize.height
    ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('Canvas is unavailable in this browser.')
    // Paint pattern in crisp ~360-640 logical units so dots/grid/gingham look balanced on 1080p.
    backdropScale = 2
    backdropWidth = canvas.width / backdropScale
    backdropHeight = canvas.height / backdropScale
    stripScale = Math.min((canvas.width * fixedSize.maxW) / bounds.width, (canvas.height * fixedSize.maxH) / bounds.height)
    offsetX = (canvas.width - bounds.width * stripScale) / 2
    offsetY = (canvas.height - bounds.height * stripScale) / 2
  } else {
    const padX = hasBackdrop ? Math.round(bounds.width * 0.24) : 0
    const padY = hasBackdrop ? Math.round(Math.max(bounds.width * 0.22, bounds.height * 0.08)) : 0
    const totalWidth = bounds.width + padX * 2
    const totalHeight = bounds.height + padY * 2
    const maxWidth = hasBackdrop ? 1400 : 1200
    stripScale = Math.min(maxWidth / totalWidth, 4096 / totalHeight)
    canvas.width = Math.ceil(totalWidth * stripScale)
    canvas.height = Math.ceil(totalHeight * stripScale)
    ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('Canvas is unavailable in this browser.')
    backdropScale = canvas.width / totalWidth
    backdropWidth = totalWidth
    backdropHeight = totalHeight
    offsetX = padX * stripScale
    offsetY = padY * stripScale
  }

  const stripBg = getComputedStyle(strip).backgroundColor
  if (hasBackdrop) {
    ctx.save()
    ctx.scale(backdropScale, backdropScale)
    paintBackdrop(ctx, backdrop, backdropWidth, backdropHeight)
    ctx.restore()

    ctx.save()
    ctx.shadowColor = 'rgba(16, 32, 41, 0.30)'
    ctx.shadowBlur = 24 * (stripScale / 2)
    ctx.shadowOffsetY = 10 * (stripScale / 2)
    ctx.fillStyle = stripBg
    ctx.fillRect(offsetX, offsetY, bounds.width * stripScale, bounds.height * stripScale)
    ctx.restore()
  }

  ctx.save()
  ctx.translate(offsetX, offsetY)
  ctx.scale(stripScale, stripScale)
  ctx.fillStyle = stripBg
  ctx.fillRect(0, 0, bounds.width, bounds.height)
  paintFrameTexture(ctx, frameById(frameId), bounds.width, bounds.height)
  images.forEach(image => drawPhoto(ctx, image, bounds, stripScale))
  strip.querySelectorAll('.strip-footer > *').forEach(element => drawFooterText(ctx, element, bounds))
  strip.querySelectorAll('.placed-sticker').forEach(element => drawSticker(ctx, element, bounds, stripScale))
  ctx.restore()
  return canvas
}

export function encodeStrip(canvas, format) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob?.type === format) resolve(blob)
      else reject(new Error('This browser could not encode ' + format + '.'))
    }, format, format === 'image/jpeg' ? .94 : undefined)
  })
}
