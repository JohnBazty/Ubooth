const collections = {
  Classic: [
    ['Classic White', '#fffdf8'], ['Classic Black', '#172b36'], ['Cream Paper', '#f5e8cf', 'paper'],
    ['Pastel Pink', '#f5d5df'], ['Powder Blue', '#c8dceb'],
  ],
  Retro: [
    ['Red Checkered', '#f9dbd5', 'check', '#a53c36'], ['Blue Checkered', '#d9e8e3', 'check', '#114c5a'],
    ['Polka Dot', '#f3e4c4', 'dots', '#92652c'], ['Analog Film', '#172b36', 'film', '#ffc801'],
    ['Vintage Newspaper', '#ecdcb9', 'lines', '#706047'], ['Retro Floral', '#f3dfbb', 'floral', '#a0533a'],
  ],
  Cute: [
    ['Pink Ribbon', '#fbdeea', 'dots', '#973964', '୨୧'], ['Strawberry Milk', '#ffdbd8', 'dots', '#973e48', '♥'],
    ['Cherry Blossom', '#ffedf0', 'floral', '#9d4664', '✿'], ['Cloud Nine', '#d9e9f1', 'clouds', '#497082', '☁'],
    ['Teddy Bear', '#efd6b9', 'paper', '#765142', '✧'], ['Love Letter', '#f8e2e5', 'lines', '#842949', '♡'],
  ],
  Creative: [
    ['Y2K Stars', '#e4def4', 'dots', '#59477d', '✦'], ['Scrapbook Memories', '#d9e8e3', 'lines', '#114c5a', '✿'],
    ['Denim', '#426781', 'lines', '#fff5d9'], ['Postage Stamp', '#f6e5c7', 'paper', '#6b4c26', '✺'],
    ['Disco Night', '#172b36', 'dots', '#eed898', '✦'], ['Flower Garden', '#dbe6c5', 'floral', '#4e633d', '✿'],
    ['Candy Shop', '#ffe3b6', 'check', '#ac536d', '♡'],
  ],
  Seasonal: [
    ['Golden Leaves', '#f8dcb2', 'floral', '#92512f', '✿'], ['Winter Lights', '#114c5a', 'dots', '#fff2b4', '✦'],
  ],
}

export const categories = ['All', ...Object.keys(collections)]
export const frames = Object.entries(collections).flatMap(([category, options]) =>
  options.map(([name, background, pattern = 'solid', accent = '#114c5a', ornament = '✦']) => ({
    id: name.toLowerCase().replaceAll(' ', '-'),
    name, category, background, pattern, accent, ornament,
    ink: ['Classic Black', 'Analog Film', 'Denim', 'Disco Night', 'Winter Lights'].includes(name) ? '#f1f6f4' : '#172b36',
    radius: category === 'Cute' ? 9 : 3,
    border: name === 'Postage Stamp' ? 2 : 0,
    layouts: name === 'Analog Film' ? ['four', 'duo', 'triple'] : undefined,
  })),
)
export const frameById = id => frames.find(frame => frame.id === id) ?? frames[0]
