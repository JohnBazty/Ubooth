// Each effect defines its full-strength value. The preview interpolates from neutral.
export const filters = [
  ['Original', {}], ['Black and White', { grayscale: 1 }],
  ['Vintage Sepia', { sepia: .65, contrast: .9 }],
  ['Warm Film', { sepia: .25, saturate: 1.3 }],
  ['Cool Tone', { hueRotate: 12, saturate: .78 }],
  ['Soft Film', { contrast: .88, brightness: 1.05 }],
  ['Dreamy', { brightness: 1.15, saturate: .75 }],
  ['Matte', { contrast: .75, brightness: 1.12 }],
  ['Faded Film', { contrast: .84, saturate: .72, sepia: .14 }],
  ['Direct Flash', { contrast: 1.35, brightness: 1.1 }],
  ['High Contrast', { contrast: 1.45 }],
  ['2000s Digicam', { contrast: 1.2, saturate: 1.5 }],
  ['Golden Hour', { sepia: .35, saturate: 1.35, brightness: 1.08 }],
  ['Pink Tone', { sepia: .25, hueRotate: 325, saturate: 1.17 }],
  ['Disposable Camera', { sepia: .20, contrast: 1.2, saturate: .85 }],
].map(([name, effects]) => ({ id: name.toLowerCase().replaceAll(' ', '-'), name, effects }))

export const adjustments = [
  ['brightness', 'Brightness', 50, 150, 100],
  ['contrast', 'Contrast', 50, 150, 100],
  ['saturate', 'Saturation', 0, 180, 100],
  ['warmth', 'Warmth', 0, 100, 0],
  ['spacing', 'Photo spacing', 0, 20, 7],
  ['border', 'Border thickness', 0, 10, 0],
]
export const defaultAdjustments = Object.fromEntries(adjustments.map(([key, , , , initial]) => [key, initial]))
const neutral = { grayscale: 0, sepia: 0, contrast: 1, saturate: 1, hueRotate: 0, brightness: 1 }

export function photoFilter(shot, values = defaultAdjustments) {
  const effects = filters.find(filter => filter.id === shot.filter)?.effects ?? {}
  const preset = Object.entries(effects).map(([key, full]) => {
    const amount = neutral[key] + (full - neutral[key]) * shot.intensity / 100
    return key === 'hueRotate' ? 'hue-rotate(' + amount + 'deg)' : key + '(' + amount + ')'
  })
  return [...preset, 'brightness(' + values.brightness + '%)', 'contrast(' + values.contrast + '%)',
    'saturate(' + values.saturate + '%)', 'sepia(' + values.warmth * .55 + '%)'].join(' ')
}
