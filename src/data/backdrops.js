export const backdropFormats = [
  { id: 'portrait', label: 'Portrait', detail: '9:16 Story / MyDay', width: 1080, height: 1920 },
  { id: 'landscape', label: 'Landscape', detail: '16:9 Wide', width: 1920, height: 1080 },
  { id: 'fit', label: 'Fit strip', detail: 'Snug mat', width: null, height: null },
]

export const backdropCategories = [
  { id: 'all', label: 'All' },
  { id: 'pro', label: 'Pro' },
  { id: 'cute', label: 'Cute' },
  { id: 'dreamy', label: 'Dreamy' },
  { id: 'bold', label: 'Editorial' },
]

export const stripBackdrops = [
  { id: 'none', name: 'No background', category: 'all', type: 'none' },

  // Professional & Minimalist
  { id: 'studio-white', name: 'Studio White', category: 'pro', type: 'solid', color: '#ffffff' },
  { id: 'warm-cream', name: 'Warm Cream', category: 'pro', type: 'solid', color: '#f6f0e4' },
  { id: 'soft-slate', name: 'Soft Slate', category: 'pro', type: 'gradient', colors: ['#e6edf0', '#c4d4dc'] },
  { id: 'arch-grid', name: 'Studio Grid', category: 'pro', type: 'pattern', pattern: 'grid', base: '#f4f6f5', accent: '#cbd8d6' },
  { id: 'midnight-studio', name: 'Midnight Studio', category: 'pro', type: 'gradient', colors: ['#155464', '#0f2029'] },
  { id: 'matte-charcoal', name: 'Matte Charcoal', category: 'pro', type: 'solid', color: '#1b2024' },

  // Cute & Pastel
  { id: 'strawberry-milk', name: 'Strawberry Dots', category: 'cute', type: 'pattern', pattern: 'dots', base: '#ffe6ee', colors: ['#ffe8f0', '#f9c6d8'], accent: '#ffffffb8' },
  { id: 'picnic-gingham', name: 'Pink Gingham', category: 'cute', type: 'pattern', pattern: 'gingham', base: '#fff5f8', accent: '#f7c5d6' },
  { id: 'buttercream-check', name: 'Butter Check', category: 'cute', type: 'pattern', pattern: 'gingham', base: '#fffbeb', accent: '#fde19a' },
  { id: 'peach-sorbet', name: 'Peach Sorbet', category: 'cute', type: 'gradient', colors: ['#ffe9d8', '#ffc4ae'] },
  { id: 'lavender-cloud', name: 'Lavender Dots', category: 'cute', type: 'pattern', pattern: 'dots', base: '#efe8ff', colors: ['#f1ebff', '#d5c6fb'], accent: '#ffffffb0' },
  { id: 'mint-matcha', name: 'Mint Matcha', category: 'cute', type: 'gradient', colors: ['#e4f4ec', '#b8decb'] },

  // Dreamy & Aesthetic
  { id: 'golden-hour', name: 'Golden Hour', category: 'dreamy', type: 'gradient', colors: ['#ffedb8', '#ffaa64'] },
  { id: 'cotton-candy', name: 'Cotton Candy', category: 'dreamy', type: 'gradient', colors: ['#ffd8ea', '#bfe2ff'] },
  { id: 'soft-sky', name: 'Soft Sky', category: 'dreamy', type: 'gradient', colors: ['#dceefb', '#a9cef0'] },
  { id: 'rose-quartz', name: 'Rose Quartz', category: 'dreamy', type: 'gradient', colors: ['#f7e4e0', '#e3bfc6'] },

  // Editorial & Bold
  { id: 'espresso-velvet', name: 'Espresso Velvet', category: 'bold', type: 'gradient', colors: ['#422b24', '#1d1311'] },
  { id: 'emerald-lounge', name: 'Emerald Lounge', category: 'bold', type: 'gradient', colors: ['#154d42', '#0b2420'] },
  { id: 'starry-night', name: 'Starry Night', category: 'bold', type: 'pattern', pattern: 'sparkles', base: '#121830', colors: ['#1a2548', '#0d1122'], accent: '#ffd666' },
]

export function backdropStyle(backdrop) {
  if (!backdrop || backdrop.type === 'none') return {}
  if (backdrop.type === 'solid') return { backgroundColor: backdrop.color }
  if (backdrop.type === 'gradient') {
    return { backgroundImage: `linear-gradient(145deg, ${backdrop.colors[0]} 0%, ${backdrop.colors[1]} 100%)` }
  }
  if (backdrop.type === 'pattern') {
    if (backdrop.pattern === 'grid') {
      return {
        backgroundColor: backdrop.base,
        backgroundImage: `linear-gradient(${backdrop.accent} 1px, transparent 1px), linear-gradient(90deg, ${backdrop.accent} 1px, transparent 1px)`,
        backgroundSize: '20px 20px',
      }
    }
    if (backdrop.pattern === 'gingham') {
      return {
        backgroundColor: backdrop.base,
        backgroundImage: `linear-gradient(90deg, ${backdrop.accent}66 50%, transparent 50%), linear-gradient(${backdrop.accent}66 50%, transparent 50%)`,
        backgroundSize: '24px 24px',
      }
    }
    if (backdrop.pattern === 'dots') {
      return {
        backgroundColor: backdrop.base,
        backgroundImage: `radial-gradient(${backdrop.accent} 2.2px, transparent 2.4px), linear-gradient(145deg, ${backdrop.colors[0]} 0%, ${backdrop.colors[1]} 100%)`,
        backgroundSize: '18px 18px, 100% 100%',
      }
    }
    if (backdrop.pattern === 'sparkles') {
      return {
        backgroundColor: backdrop.base,
        backgroundImage: `radial-gradient(${backdrop.accent}cc 1.4px, transparent 1.7px), radial-gradient(#ffffff88 1px, transparent 1.3px), linear-gradient(145deg, ${backdrop.colors[0]} 0%, ${backdrop.colors[1]} 100%)`,
        backgroundSize: '34px 34px, 22px 22px, 100% 100%',
        backgroundPosition: '0 0, 11px 13px, 0 0',
      }
    }
  }
  return {}
}
