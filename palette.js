/* Scene palette: every colour the 3D scene uses. main.js reads from here and
   should never hard-code a colour. Page chrome colours live in styles.css.
   The scene is always a pastel morning.
   Keep hex values 6-digit: main.js parses them, and appends alpha to coat bellies. */
const PALETTE = {
  lawn: { light: '#bad694', dark: '#aecd89' }, // mowing stripes
  grazed: { worn: '#d4d7a6', soil: '#c9ba9b' },
  blades: { grass: ['#d1e2aa', '#95c473', '#c4de9e'] },
  flowers: {
    petals: ['#f6e3a1', '#f6e3a1', '#fff4d6', '#f7c9a2'], // lawn daisies; yellow listed twice to weight it
    highlight: '#fff6dc',
  },
  bed: { soil: '#cfb99d', leaf: '#8fc479', petals: ['#f6c4d8', '#f7c9a2', '#f6e3a1', '#d9c8f2', '#fff7ef', '#f5a3b9'] },
  veg: { soil: '#d3bd9f', furrow: '#bea686', leaves: ['#9fcf86', '#b5dc95', '#8cc47a'] },
  stone: { light: '#efe7da', shade: '#d6cbb8', patio: '#e6dccb' },
  water: { shallow: '#c2e6fb', deep: '#7eb2ee', sparkle: 'rgba(255, 255, 255, .45)' },
  lily: { pad: '#93cb8a', padShade: '#7fba79', flower: '#f9cde0', centre: '#f6e3a1' },
  edgeFade: '#e6edcd',

  cottage: { wall: '#fbf1e4', roof: '#e9a99a', door: '#9cc3d9', window: '#d7ecf7', frame: '#fffdf8', chimney: '#dcb9a5', shrub: '#97c885' },

  tree: {
    trunk: '#b68e6f',
    leaf: '#97c885',
    fresh: '#a9ce8e',
    spring: '#a0ca8a',
    sage: '#9cc988',
    deep: '#93c881',
    lime: '#a7cd8e',
    blossom: '#f6c4d8',
    fruit: '#f4a68c',
  },
  cloud: { base: '#fff4f0', glowMorning: '#4a3c44' },
  light: {
    morning: { sky: '#fff3ee', ground: '#d4e6c6', sun: '#ffd9b4' },
  },

  /* b: base fur, d: stripes and shading, belly: chest and paws, pt: point colour */
  coats: {
    ginger: { b: '#efb183', d: '#dc9461', belly: '#f8e2cc' },
    black: { b: '#57504d', d: '#46403e', belly: '#625b57' },
    tuxedo: { b: '#504b56', d: '#423d47', belly: '#f6f3ec' },
    grey: { b: '#aaa9a6', d: '#7d7b77', belly: '#dedbd5' },
    calico: { b: '#f5efe4', d: '#d5cec3', belly: '#fffaf2' },
    siamese: { b: '#ece3cf', d: '#d0c4ac', belly: '#fbf4e4', pt: '#816251' },
    cream: { b: '#f4dcb6', d: '#e0c194', belly: '#fbf0dc' },
  },
  cat: {
    nose: '#f2b3be',
    pupil: '#1e1c1a',
    patchOrange: '#f0bb8e',
    patchBlack: '#7f7570',
    pointShadeClear: 'rgba(90, 64, 50, 0)',
    pointShade: 'rgba(90, 64, 50, .6)',
  },

  heart: '#f5a3b9',
  snooze: { fill: '#ffffff', outline: 'rgba(30, 40, 30, .55)' },
  butterfly: { wings: ['#f6e3a1', '#ffffff', '#f7c6d9', '#c3dcf5'], body: '#98755e' },
  treatBag: { body: '#f2a7a0', band: '#e48e88', label: '#fff7ea' },
};
