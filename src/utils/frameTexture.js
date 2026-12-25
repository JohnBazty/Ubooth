// These vector textures mirror the frame patterns in index.css at export resolution.
export function paintFrameTexture(ctx, frame, width, height) {
  const { pattern, accent } = frame
  ctx.save()
  ctx.fillStyle = accent

  if (pattern === 'film') {
    ctx.globalAlpha = .78
    for (let y = 7; y < height - 7; y += 13) {
      const gap = Math.min(6, height - 7 - y)
      ctx.fillRect(5, y, 5, gap)
      ctx.fillRect(width - 10, y, 5, gap)
    }
  } else if (pattern === 'lines' || pattern === 'paper') {
    const paper = pattern === 'paper'
    ctx.strokeStyle = '#172b36'
    ctx.globalAlpha = paper ? .045 : .13
    ctx.translate(0, height)
    if (paper) ctx.rotate(-Math.PI / 10)
    ctx.beginPath()
    for (let i = -height - width; i < height + width; i += paper ? 5 : 10) {
      ctx.moveTo(-height, i + .5)
      ctx.lineTo(width + height, i + .5)
    }
    ctx.stroke()
  } else if (pattern !== 'solid') {
    const size = { check: [16, 16], dots: [12, 12], floral: [19, 19], clouds: [20, 18] }[pattern]
    if (size) {
      const [w, h] = size
      const tile = document.createElement('canvas')
      tile.width = w * 4
      tile.height = h * 4
      const ink = tile.getContext('2d')
      ink.scale(4, 4)
      ink.fillStyle = accent
      const ellipse = (x, y, rx, ry) => {
        ink.beginPath()
        ink.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
        ink.fill()
      }
      if (pattern === 'check') {
        ink.globalAlpha = .64
        ink.fillRect(w / 2, 0, w / 2, h / 2)
        ink.fillRect(0, h / 2, w / 2, h / 2)
      } else if (pattern === 'dots') {
        ellipse(6, 6, 1.15, 1.15)
      } else if (pattern === 'floral') {
        ink.globalAlpha = .5
        ellipse(7.6, 4.75, 1.1, 1.05)
        ellipse(11.8, 8.55, 1.45, 1.35)
        ellipse(7.6, 12.7, 1.1, 1.05)
      } else {
        ink.globalAlpha = .66
        ink.fillStyle = '#fff'
        ellipse(6, 8.1, 3.6, 2.7)
      }
      const repeat = ctx.createPattern(tile, 'repeat')
      repeat.setTransform(new DOMMatrix().scale(.25))
      ctx.fillStyle = repeat
      ctx.fillRect(0, 0, width, height)
    }
  }
  ctx.restore()
}
