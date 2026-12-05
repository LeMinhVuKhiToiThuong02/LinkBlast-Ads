// How a level looks: the game's own skins (Assets/Game/Skins). Names like 'block' are pictures (block.png), gray ones
// that are drawn in a color, except shine, pictures and baseShine, drawn as they are.
// - colors: one for each path. backdrop: the page's colors from top to bottom.
// - node: a block or disc. shine: over every node. pictures: over the node of each color instead (a flag).
// - nodes: a finished picture for each color instead of those three; build.py colors them as the game does.
// - particle: what flies off, in the path's color.
// - symbols: how many symbol pictures there are to go around; 0 for none.
// - base, baseShine, neck: the ring around a node with a path, and where the path flows into it.
// - line: bands laid over each other, each a share of the path's width in a shade of its color (opacity: see-through).
//   glosses: see-through white stripes, `offset` of the path's width to the right of where the path is heading
//   (negative: to the left); dash: lengths on and off, starting at the path's loose end, `dashStart` into them.
//   All in path widths.
// - stars: white specks along the path, from its loose end: [along, across, radius, opacity], again every
//   starsEvery. In path widths too.
const PALETTE = [
  '#f4504d', '#ffd23f', '#3ed9c3', '#4c8dff', '#a970ff', '#ff74b8', '#6fdd4b', '#ff9a2e',
  '#eef2fa', '#b8855c', '#9e2138', '#2b3da8', '#c7f24c', '#8c94a8', '#db33db', '#148052',
];

const numbered = (name, count) => Array.from({ length: count }, (_, i) => name + i);

const SKINS = {
  block: {
    colors: PALETTE,
    backdrop: ['#4668cc', '#3552ac', '#243c8c'],
    slot: '#263777',
    frame: 'rgba(26,40,96,.95)',
    deck: '#334aa1',
    fill: 'block',
    node: 'block',
    shine: 'shine',
    particle: 'block',
    symbols: 10,
    line: [{ width: 1, shade: 1 }],
    glosses: [{ offset: 0, width: 0.28, opacity: 0.56 }],
  },
  flag: {
    colors: ['#e5261f', '#5a5fc7', '#ffdd33', '#ff9a33'],
    backdrop: ['#7cc6f2', '#5faae5', '#428ed8'],
    slot: '#1a4a8e',
    frame: 'rgba(17,53,107,.95)',
    deck: '#2364c0',
    fill: 'flagfill',
    node: 'flagnode',
    particle: 'flagnode',
    // Switzerland, the United States, China, India.
    pictures: ['flag0', 'flag1', 'flag2', 'flag3'],
    symbols: 0,
    base: 'flagbase',
    baseShine: 'flagbaseshine',
    neck: 'flagneck',
    // Read off FlagLine.png, which shades the path from its edges to its middle, and FlagLineShine.png.
    line: [
      { width: 0.76, shade: 0.88 }, { width: 0.66, shade: 0.91 }, { width: 0.56, shade: 0.935 },
      { width: 0.46, shade: 0.955 }, { width: 0.36, shade: 0.975 }, { width: 0.22, shade: 0.99 },
    ],
    glosses: [{ offset: -0.22, width: 0.07, opacity: 0.45 }],
  },
  planet: {
    // As many as the level with this skin needs.
    colors: PALETTE.slice(0, 7),
    backdrop: ['#2e266e', '#1b1748', '#080822'],
    slot: '#1b1a45',
    frame: 'rgba(14,13,42,.95)',
    deck: '#24235d',
    fill: 'planetfill',
    nodes: numbered('planet', 7),
    particle: 'planetpiece',
    symbols: 0,
    base: 'planetbase',
    baseShine: 'planetbaseshine',
    neck: 'planetneck',
    // Read off PlanetLine.png and PlanetLineShine.png.
    line: [
      { width: 0.7, shade: 0.74 }, { width: 0.62, shade: 0.775 }, { width: 0.53, shade: 0.81 },
      { width: 0.44, shade: 0.845 }, { width: 0.35, shade: 0.88 }, { width: 0.26, shade: 0.92 },
      { width: 0.17, shade: 0.955 }, { width: 0.08, shade: 0.99 },
    ],
    // Together they get brighter towards the middle.
    glosses: [
      { offset: 0, width: 0.28, opacity: 0.13 }, { offset: 0, width: 0.22, opacity: 0.15 },
      { offset: 0, width: 0.156, opacity: 0.19 }, { offset: 0, width: 0.094, opacity: 0.23 },
      { offset: 0, width: 0.03, opacity: 0.28 },
    ],
    starsEvery: 4,
    stars: [
      [0.05, 0.20, 0.016, 1.00], [0.05, -0.23, 0.013, 0.98], [0.06, 0.15, 0.009, 0.99], [0.49, 0.28, 0.013, 0.65],
      [0.77, 0.28, 0.011, 0.74], [0.85, 0.35, 0.014, 0.65], [0.93, -0.32, 0.010, 0.90], [1.03, 0.26, 0.012, 1.00],
      [1.13, 0.26, 0.015, 0.69], [1.21, 0.18, 0.012, 0.68], [1.37, 0.30, 0.013, 0.79], [1.38, 0.16, 0.009, 0.75],
      [1.50, 0.27, 0.012, 0.66], [1.61, 0.31, 0.012, 0.78], [1.89, 0.26, 0.011, 0.89], [1.89, 0.19, 0.012, 0.81],
      [1.95, 0.16, 0.015, 0.98], [2.00, -0.18, 0.012, 1.00], [2.21, -0.16, 0.012, 0.80], [2.29, -0.22, 0.015, 0.73],
      [2.42, 0.21, 0.015, 0.69], [2.69, -0.31, 0.015, 0.94], [2.75, -0.24, 0.011, 0.79], [2.80, -0.18, 0.011, 1.00],
      [3.21, -0.29, 0.016, 1.00], [3.34, 0.18, 0.013, 0.77], [3.49, -0.24, 0.008, 0.70], [3.76, 0.18, 0.015, 0.81],
      [3.78, -0.32, 0.014, 0.84], [3.79, 0.15, 0.008, 0.67],
    ],
  },
  neon: {
    colors: PALETTE.slice(0, 14),
    backdrop: ['#5c0c68', '#301751', '#04223a'],
    slot: '#1f1233',
    frame: 'rgba(15,8,28,.95)',
    deck: '#2a1845',
    fill: 'neonfill',
    nodes: numbered('neon', 14),
    particle: 'neonpiece',
    symbols: 0,
    base: 'neonbase',
    baseShine: 'neonbaseshine',
    // Read off NeonLine.png: a glow that gets stronger towards a solid core; and NeonLineShine.png: a faint stripe
    // with bright dashes on it.
    line: [
      { width: 0.8, shade: 1, opacity: 0.16 }, { width: 0.66, shade: 1, opacity: 0.24 },
      { width: 0.53, shade: 1, opacity: 0.27 }, { width: 0.42, shade: 1, opacity: 0.47 }, { width: 0.344, shade: 1 },
    ],
    glosses: [
      { offset: 0, width: 0.13, opacity: 0.42 },
      {
        offset: 0, width: 0.13, opacity: 0.83, dashStart: 17 / 128,
        dash: [35, 34, 61, 39, 15, 24, 15, 33].map(pixels => pixels / 128),
      },
    ],
  },
};

if (typeof module !== 'undefined') module.exports = SKINS;
