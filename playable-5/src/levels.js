// Played in this order. All are the game's own levels, copied from Assets/Game/Levels.
// skin: see skins.js. links: pairs of neighboring blocks, the end of one color and the start of the next: the colors
// form one chain, drawn in one stroke from the first color's start, in the order of flows. Lifting the finger before
// the end clears the board.
// timeLimit: seconds to solve it in, counted down from when it opens; when they run out the ad ends on the end card,
// as it does once the last level is solved. badge: its kind in the game. rule: shown under the title.
const LEVELS = [
  {
    // Tier_2_Medium, pack 6 "5x6", level 1 (Set06_01), a Links level
    w: 5, h: 6,
    skin: 'bubble',
    flows: [
      [12, 11, 10, 15],
      [20, 25, 26, 27, 28, 29, 24],
      [23, 22, 21, 16],
      [17, 18, 19, 14, 9, 4, 3, 2, 1, 0, 5],
      [6, 7, 8, 13],
    ],
    links: [15, 20, 24, 23, 16, 17, 5, 6, 13, 12],
    hintOrder: [0, 1, 2, 3, 4],
    hints: 2,
    title: 'Link them all in ONE stroke!',
    rule: 'Start at the glowing bubble, follow the links and never lift your finger',
    praise: 'Amazing!',
    timeLimit: 60,
    badge: 'LINKS 5×6',
  },
];

if (typeof module !== 'undefined') module.exports = LEVELS;
