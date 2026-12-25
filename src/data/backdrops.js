export const stripBackdrops = [
  { id: 'none', name: 'No background', type: 'none' },
  { id: 'warm-cream', name: 'Warm Cream', type: 'solid', color: '#f6f0e4' },
  { id: 'mint-mist', name: 'Mint Mist', type: 'gradient', colors: ['#e4f2ed', '#bddad0'] },
  { id: 'golden-hour', name: 'Golden Hour', type: 'gradient', colors: ['#ffedb8', '#ffb969'] },
  { id: 'blush-film', name: 'Blush Film', type: 'gradient', colors: ['#fde4e8', '#f2c1d1'] },
  { id: 'soft-sky', name: 'Soft Sky', type: 'gradient', colors: ['#dceefb', '#b1d3ee'] },
  { id: 'midnight-studio', name: 'Midnight Studio', type: 'gradient', colors: ['#155464', '#0f2029'] },
  { id: 'matte-charcoal', name: 'Matte Charcoal', type: 'solid', color: '#1b2024' },
]

export function backdropCss(backdrop) {
  if (!backdrop || backdrop.type === 'none') return 'transparent'
  if (backdrop.type === 'solid') return backdrop.color
  if (backdrop.type === 'gradient') {
    return `linear-gradient(145deg, ${backdrop.colors[0]} 0%, ${backdrop.colors[1]} 100%)`
  }
  return 'transparent'
}
