// Color-only CSS filters can be applied pixel by pixel when Canvas filter is unavailable.
const gray = [.2126, .7152, .0722]
const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1]
const sepia = [.393, .769, .189, .349, .686, .168, .272, .534, .131]

function mixMatrix(target, amount) {
  return target.map((value, index) => identity[index] + (value - identity[index]) * amount)
}

function colorMatrix(name, amount) {
  if (name === 'grayscale') return mixMatrix([...gray, ...gray, ...gray], amount)
  if (name === 'sepia') return mixMatrix(sepia, amount)
  if (name === 'saturate') {
    const luma = [.213, .715, .072]
    return mixMatrix([...luma, ...luma, ...luma], 1 - amount)
  }
  if (name === 'hue-rotate') {
    const radians = amount * Math.PI / 180
    const cos = Math.cos(radians)
    const sin = Math.sin(radians)
    return [
      .213 + .787 * cos - .213 * sin, .715 - .715 * cos - .715 * sin, .072 - .072 * cos + .928 * sin,
      .213 - .213 * cos + .143 * sin, .715 + .285 * cos + .140 * sin, .072 - .072 * cos - .283 * sin,
      .213 - .213 * cos - .787 * sin, .715 - .715 * cos + .715 * sin, .072 + .928 * cos + .072 * sin,
    ]
  }
  return [amount, 0, 0, 0, amount, 0, 0, 0, amount]
}

export function applyPhotoFilters(ctx, width, height, cssFilter) {
  const pixels = ctx.getImageData(0, 0, width, height)
  const data = pixels.data
  for (const [, name, number, unit] of cssFilter.matchAll(/([\w-]+)\((-?[\d.]+)(%|deg)?\)/g)) {
    const amount = Number(number) / (unit === '%' ? 100 : 1)
    if (amount === (['grayscale', 'sepia', 'hue-rotate'].includes(name) ? 0 : 1)) continue
    const [rr, rg, rb, gr, gg, gb, br, bg, bb] = colorMatrix(name, amount)
    const offset = name === 'contrast' ? 127.5 * (1 - amount) : 0
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2]
      data[i] = rr * r + rg * g + rb * b + offset
      data[i + 1] = gr * r + gg * g + gb * b + offset
      data[i + 2] = br * r + bg * g + bb * b + offset
    }
  }
  ctx.putImageData(pixels, 0, 0)
}
