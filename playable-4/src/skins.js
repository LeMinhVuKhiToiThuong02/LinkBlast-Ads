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
  flag: {
    // The skin's own flow colors (Skin_Flag.asset), one for each flag.
    colors: ['#e5261f', '#5a5fc7', '#ffdd33', '#ff9a33', '#d4285a', '#f4f4f4', '#7a7f8a', '#2a74d6', '#a31836'],
    backdrop: ['#7cc6f2', '#5faae5', '#428ed8'],
    slot: '#1a4a8e',
    frame: 'rgba(17,53,107,.95)',
    deck: '#2364c0',
    fill: 'flagfill',
    node: 'flagnode',
    particle: 'flagnode',
    pictures: numbered('flag', 9),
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
};

if (typeof module !== 'undefined') module.exports = SKINS;
