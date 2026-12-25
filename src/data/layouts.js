export const layouts = [
  { id: 'four', name: 'Classic four-cut', count: 4, columns: 1, ratio: '3 / 2' },
  { id: 'duo', name: 'Duo strip', count: 2, columns: 1, ratio: '3 / 2' },
  { id: 'triple', name: 'Triple strip', count: 3, columns: 1, ratio: '3 / 2' },
  { id: 'square', name: 'Square collage', count: 4, columns: 2, ratio: '1' },
  { id: 'six', name: 'Six-shot collage', count: 6, columns: 2, ratio: '3 / 2' },
  { id: 'single', name: 'Single portrait', count: 1, columns: 1, ratio: '4 / 5' },
  { id: 'instant', name: 'Instant photo', count: 1, columns: 1, ratio: '1' },
]
export const layoutById = id => layouts.find(layout => layout.id === id)
export const samples = Array.from({ length: 6 }, (_, i) => ({
  src: (import.meta.env?.BASE_URL ?? '/') + 'photos/shot-' + (i + 1) + '.jpg',
  filter: 'original',
  intensity: 100,
  mirrored: false,
}))
