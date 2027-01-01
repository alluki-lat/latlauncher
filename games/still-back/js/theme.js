// Still back — палитры ярусов. Цвет, материал, свет, небо и туман каждого места
const L = (l, c, r, e) => ({ l, c, r, e });
export const THEMES = {
  hall: {
    id: 'hall', n: 'Вестибюль', m: { floor: L('rubber', '#1d7a55', 1), wall: L('plaster', '#eef1ea', 1), band: L('plaster', '#12805a', .62), ceil: L('acou', '#f4f6f0', 1), trim: L('plaster', '#0c5c40', .5), step: L('terr', '#dfe3da', 1), acc: L('plaster', '#f6c700', .6), acc2: L('plaster', '#e5392f', .6), dark: L('rubber', '#11382a', 1), lamp: L('plaster', '#fff6e4', 1, 24), glow: L('plaster', '#c9ffa6', 1, 1.2), pit: L('conc', '#4c6a5e', 1), metal: L('metal', '#c9d2cd', 1), block: L('terr', '#f0f2ea', 1), bench: L('slat', '#c98d4e', .8), glass: L('plaster', '#bfe9dc', .2) },
    fog: ['#c9ddd2', .0125, .85], port: [.42, .46, .42], sky: { a: [.34, .62, 1.05], b: [1.05, 1.12, 1.1], d: [.38, .86, .33], c: [3.2, 2.9, 2.3] }, ex: 1, bl: .06, ga: [.97, 1.02, 1], gb: [1.02, 1.01, .97], paint: ['#0b7a4b', '#f6c700', '#f2fff0', '#e5392f'], am: 'hall', step: 'rubber'
  },
  metro: {
    id: 'metro', n: 'Переход', m: { floor: L('terr', '#b9ada0', 1), wall: L('metro', '#f0b51f', 1), band: L('metro', '#1b3aa6', 1), ceil: L('conc', '#b9b4aa', 1), trim: L('metal', '#d8d4cc', 1), step: L('terr', '#8f877d', 1), acc: L('tile', '#1b3aa6', 1), acc2: L('tile', '#e0452f', 1), dark: L('tile', '#15171f', 1), lamp: L('plaster', '#f4f7ff', 1, 24), glow: L('plaster', '#ffe27a', 1, 1.2), pit: L('conc', '#3c3a3a', 1), metal: L('metal', '#c8ccd4', 1), block: L('tile', '#f5f2e8', 1), bench: L('slat', '#8c4f2b', .8), glass: L('plaster', '#cfe3ff', .2) },
    fog: ['#c7a968', .0135, .5], port: [.36, .29, .15], sky: { a: [.04, .06, .16], b: [.3, .22, .2], d: [-.4, .8, .3], c: [0, 0, 0], st: 1 }, ex: 1.08, bl: .075, ga: [.95, .97, 1.06], gb: [1.04, 1.01, .94], paint: ['#f5f2e8', '#1b3aa6', '#e0452f', '#15171f'], am: 'metro', step: 'tile'
  },
  pool: {
    id: 'pool', n: 'Бассейн', m: { floor: L('tile', '#dcefee', 1), wall: L('tile', '#f4fbf9', 1), band: L('mosa', '#20a7b5', 1), ceil: L('plaster', '#f6fbfa', 1), trim: L('mosa', '#ff6f5e', 1), step: L('mosa', '#8fdbe0', 1), acc: L('mosa', '#ff7a66', 1), acc2: L('mosa', '#134f8a', 1), dark: L('mosa', '#0e3c66', 1), lamp: L('plaster', '#ffffff', 1, 22), glow: L('plaster', '#9ffcff', 1, 1.2), pit: L('mosa', '#1f9fb4', 1), metal: L('metal', '#dfe8ea', 1), block: L('mosa', '#eef9f9', 1), bench: L('tile', '#ffffff', 1), glass: L('plaster', '#c9fbff', .2) },
    fog: ['#bfe6e6', .0115, .9], port: [.42, .52, .53], sky: { a: [.16, .5, .95], b: [1.05, 1.15, 1.15], d: [-.34, .88, .33], c: [3.6, 3.3, 2.7] }, ex: .98, bl: .07, ga: [.94, 1.02, 1.05], gb: [1.02, 1, .98], paint: ['#134f8a', '#ff6f5e', '#20a7b5', '#ffffff'], am: 'pool', step: 'tile', wet: 1
  },
  night: {
    id: 'night', n: 'Ночной корпус', m: { floor: L('lino', '#3a4674', 1), wall: L('plaster', '#5563a0', 1), band: L('rib', '#313d70', 1), ceil: L('acou', '#4b5a9c', 1, .1), trim: L('plaster', '#c6ff8f', 1, .55), step: L('lino', '#5160a0', 1), acc: L('plaster', '#d83a55', .7), acc2: L('plaster', '#d83a55', .7), dark: L('rubber', '#1b2142', 1), lamp: L('plaster', '#ff6a50', 1, 7), glow: L('plaster', '#c6ff8f', 1, 2.1), pit: L('conc', '#232a4c', 1), metal: L('metal', '#98a2c4', 1), block: L('conc', '#7482c0', 1), bench: L('slat', '#7a4c52', .8), glass: L('plaster', '#a9b9ff', .2) },
    fog: ['#10193f', .019, .8], port: [.09, .13, .22], sky: { a: [.012, .02, .07], b: [.08, .11, .24], d: [.3, .82, -.45], c: [.34, .46, .8], st: 1 }, ex: 2.5, bl: .13, glow: 1.25, ga: [.86, .96, 1.14], gb: [1.06, 1.02, .9], paint: ['#c6ff8f', '#c6ff8f', '#c6ff8f', '#ff5b46'], lum: 1, am: 'night', step: 'lino'
  },
  plan: {
    id: 'plan', n: 'План эвакуации', m: { floor: L('plan', '#ffffff', 1), wall: L('plan', '#ffffff', 1), band: L('plan', '#ffffff', 1), ceil: L('plan', '#ffffff', 1), trim: L('plaster', '#10150f', 1), step: L('plan', '#ffffff', 1), acc: L('plaster', '#e2231a', .8), acc2: L('plaster', '#0b7a4b', .8), dark: L('plaster', '#10150f', 1), lamp: L('plaster', '#ffffff', 1, 14), glow: L('plaster', '#e2231a', 1, 1), pit: L('plan', '#dfe6de', 1), metal: L('plaster', '#10150f', .8), block: L('plan', '#ffffff', 1), bench: L('plaster', '#10150f', 1), glass: L('plaster', '#dff3e6', .2) },
    fog: ['#f4f8f2', .0165, .98], port: [.8, .84, .8], sky: { a: [.95, 1, .96], b: [1.12, 1.14, 1.1], d: [.3, .9, .3], c: [.55, .55, .52] }, ex: 1.2, bl: .03, paint: ['#10150f', '#e2231a', '#0b7a4b', '#10150f'], ink: 1, am: 'plan', step: 'paper'
  }
};
export const ORDER = ['hall', 'metro', 'pool', 'night', 'plan'];
