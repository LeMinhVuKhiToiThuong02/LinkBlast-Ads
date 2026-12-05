// Played in this order. All are the game's own levels, copied from Assets/Game/Levels.
// skin: see skins.js. bridges: cells with a bridge; a crossing under one is an extra cell after the grid (see
// board.js). upright: bridges whose deck runs up and down.
// hintOrder: the order in which the hand shows the colors, the shortest ones first.
// The ad ends on the end card once the last level is solved.
const LEVELS = [
  {
    // Tier_3_Hard, pack 11 "Bridges 9x9", level 30 (Set11_30)
    w: 9, h: 9,
    skin: 'ocean',
    bridges: [28, 33, 40],
    upright: [28],
    flows: [
      [48, 47, 38, 29, 81, 27, 18, 9, 0, 1],
      [15, 14, 23, 32, 33, 34, 43, 44, 53, 62, 71, 80, 79, 78, 77, 76, 75],
      [25, 16, 7, 6, 5, 4, 3, 2],
      [46, 55, 64],
      [20, 21, 30, 39, 40, 41, 50, 59, 60],
      [56, 57, 58, 67, 68, 69, 70, 61, 52, 51, 42, 82, 24],
      [66, 65, 74, 73, 72, 63, 54, 45, 36, 37, 28, 19, 10, 11, 12, 13, 22, 31, 83, 49],
      [8, 17, 26, 35],
    ],
    hintOrder: [3, 7, 2, 4, 0, 5, 1, 6],
    title: 'Cross the bridges to connect them all!',
    praise: 'Amazing!',
  },
];

if (typeof module !== 'undefined') module.exports = LEVELS;
