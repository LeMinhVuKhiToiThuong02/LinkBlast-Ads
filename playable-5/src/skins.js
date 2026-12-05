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
  bubble: {
    colors: PALETTE.slice(0, 5),
    backdrop: ['#62d837', '#3caa46', '#167c55'],
    slot: '#17573a',
    frame: 'rgba(15,61,42,.95)',
    deck: '#1f764f',
    fill: 'bubblefill',
    nodes: numbered('bubble', 5),
    particle: 'bubblepiece',
    symbols: 0,
    base: 'bubblebase',
    baseShine: 'bubblebaseshine',
    neck: 'bubbleneck',
    // Read off BubbleLine.png, a see-through tube with stronger edges, and BubbleLineShine.png.
    line: [{ width: 0.71, shade: 0.8, opacity: 0.85 }, { width: 0.5, shade: 1.15, opacity: 0.6 }],
    glosses: [{ offset: -0.2, width: 0.05, opacity: 0.75 }],
    // The clasp between two linked blocks: the fading piece in the first color over the piece in the second, white
    // until both colors are joined.
    clasp: { piece: 'bubbleclasp', first: 'bubbleclaspfade', shine: 'bubbleclaspshine', socket: 'rgba(255,255,255,.75)' },
  },
};

if (typeof module !== 'undefined') module.exports = SKINS;
