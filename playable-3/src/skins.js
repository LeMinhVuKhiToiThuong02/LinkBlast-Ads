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
  ocean: {
    colors: PALETTE.slice(0, 8),
    backdrop: ['#2fadca', '#1d6ea1', '#0b2f78'],
    slot: '#0d335c',
    frame: 'rgba(8,31,66,.95)',
    // The slot made 1.35 times brighter, as Bridge.prefab's deckBrightness does.
    deck: '#11457c',
    fill: 'oceanfill',
    nodes: numbered('ocean', 8),
    particle: 'oceanpiece',
    symbols: 0,
    base: 'oceanbase',
    baseShine: 'oceanbaseshine',
    neck: 'oceanneck',
    // Read off OceanLine.png and OceanLineShine.png: a stripe, and bubbles every 4 path widths.
    line: [
      { width: 0.76, shade: 0.835 }, { width: 0.66, shade: 0.85 }, { width: 0.56, shade: 0.89 },
      { width: 0.46, shade: 0.925 }, { width: 0.36, shade: 0.95 }, { width: 0.22, shade: 0.98 },
    ],
    glosses: [{ offset: -0.25, width: 0.06, opacity: 0.45 }],
    starsEvery: 4,
    stars: [
      [0.685, -0.072, 0.078, 0.6], [1.417, 0.106, 0.086, 0.6], [1.723, 0.031, 0.059, 0.6], [2.392, -0.051, 0.07, 0.6],
      [2.889, 0.115, 0.074, 0.6], [3.038, -0.113, 0.105, 0.6], [3.332, -0.048, 0.082, 0.6], [3.63, -0.135, 0.082, 0.6],
    ],
  },
};

if (typeof module !== 'undefined') module.exports = SKINS;
