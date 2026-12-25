export const stickerCategories = ['All', 'Cute', 'Stars', 'Nature', 'Fun', 'Shapes']

// Text-presentation monochrome glyphs so CSS color & Canvas fillStyle recolor every sticker reliably.
export const stickers = [
  // Cute
  { symbol: '♥\uFE0E', name: 'Heart', category: 'Cute' },
  { symbol: '♡', name: 'Heart outline', category: 'Cute' },
  { symbol: '❥', name: 'Tilted heart', category: 'Cute' },
  { symbol: '❣\uFE0E', name: 'Heart exclamation', category: 'Cute' },
  { symbol: '୨୧', name: 'Ribbon bow', category: 'Cute' },
  { symbol: 'ღ', name: 'Curly heart', category: 'Cute' },
  { symbol: '✿', name: 'Flower', category: 'Cute' },
  { symbol: '❀', name: 'Blossom', category: 'Cute' },
  { symbol: '✾', name: 'Petal bloom', category: 'Cute' },

  // Stars
  { symbol: '✦', name: 'Sparkle', category: 'Stars' },
  { symbol: '✧', name: 'Hollow sparkle', category: 'Stars' },
  { symbol: '★', name: 'Star', category: 'Stars' },
  { symbol: '☆', name: 'Star outline', category: 'Stars' },
  { symbol: '✶', name: 'Six-point star', category: 'Stars' },
  { symbol: '✷', name: 'Starburst', category: 'Stars' },
  { symbol: '✸', name: 'Sunburst', category: 'Stars' },
  { symbol: '✺', name: 'Star flower', category: 'Stars' },
  { symbol: '✴\uFE0E', name: 'Eight-point star', category: 'Stars' },

  // Nature
  { symbol: '☁\uFE0E', name: 'Cloud', category: 'Nature' },
  { symbol: '☀\uFE0E', name: 'Sun', category: 'Nature' },
  { symbol: '☾', name: 'Crescent moon', category: 'Nature' },
  { symbol: '❄\uFE0E', name: 'Snowflake', category: 'Nature' },
  { symbol: '☘\uFE0E', name: 'Clover', category: 'Nature' },
  { symbol: '☂\uFE0E', name: 'Umbrella', category: 'Nature' },
  { symbol: '⚘', name: 'Sprout', category: 'Nature' },

  // Fun
  { symbol: '☻', name: 'Smiley', category: 'Fun' },
  { symbol: '☺\uFE0E', name: 'Happy face', category: 'Fun' },
  { symbol: '♪', name: 'Music note', category: 'Fun' },
  { symbol: '♫', name: 'Double notes', category: 'Fun' },
  { symbol: '♛', name: 'Crown', category: 'Fun' },
  { symbol: '♕', name: 'Crown outline', category: 'Fun' },
  { symbol: '⚡\uFE0E', name: 'Lightning', category: 'Fun' },
  { symbol: '✈\uFE0E', name: 'Airplane', category: 'Fun' },
  { symbol: '✎', name: 'Pencil', category: 'Fun' },

  // Shapes
  { symbol: '↝', name: 'Swirl', category: 'Shapes' },
  { symbol: '∞', name: 'Infinity', category: 'Shapes' },
  { symbol: '❖', name: 'Diamond cluster', category: 'Shapes' },
  { symbol: '◆', name: 'Diamond', category: 'Shapes' },
  { symbol: '◎', name: 'Target ring', category: 'Shapes' },
  { symbol: '✕', name: 'Cross', category: 'Shapes' },
]

export const stickerColors = [
  ['Gold', '#ffc801'],
  ['Ivory', '#fffdf8'],
  ['Blush', '#f4729e'],
  ['Berry', '#c8234a'],
  ['Peach', '#ff8e53'],
  ['Sky', '#4da8e8'],
  ['Lavender', '#a78bfa'],
  ['Mint', '#45c49e'],
  ['Teal', '#114c5a'],
  ['Ink', '#172b36'],
]

export const palette = [
  ['Arctic Powder', '#f1f6f4'], ['Mystic Mint', '#d9e8e3'], ['Forsythia', '#ffc801'],
  ['Deep Saffron', '#ff9932'], ['Nocturnal', '#114c5a'], ['Oceanic Noir', '#172b36'],
]
export const fontFamilies = {
  'DM Sans': '"DM Sans Variable", "DM Sans", sans-serif',
  'Playfair Display': '"Playfair Display Variable", "Playfair Display", Georgia, serif',
  'Caveat': '"Caveat", cursive',
  'Dancing Script': '"Dancing Script", cursive',
  'Pacifico': '"Pacifico", cursive',
  'Fredoka': '"Fredoka", sans-serif',
  'Poppins': '"Poppins", sans-serif',
  'Space Grotesk': '"Space Grotesk", sans-serif',
  'Cormorant Garamond': '"Cormorant Garamond", Georgia, serif',
  'Abril Fatface': '"Abril Fatface", Georgia, serif',
  'Bebas Neue': '"Bebas Neue", sans-serif',
  'Space Mono': '"Space Mono", monospace',
  'Georgia': 'Georgia, serif',
  'Courier New': '"Courier New", monospace',
}

export const fonts = Object.keys(fontFamilies)
