// Played in this order. All are the game's own levels, copied from Assets/Game/Levels.
// skin: see skins.js. holes: cells missing from the board. walls: pairs of neighboring cells with a wall between them.
// hintOrder: the order in which the hand shows the colors, the shortest ones first. hints: how many of them it shows
// (all when left out); after those the player is on their own.
// timeLimit: seconds to solve it in, counted down from when it opens; when they run out the ad ends on the end card,
// as it does once the last level is solved. badge: its kind in the game.
const LEVELS = [
  {
    // Tier_6_Legend, pack 1 "12x14", level 1 (Set01_01)
    w: 12, h: 14,
    skin: 'flag',
    holes: [
      0, 1, 2, 3, 4, 5, 12, 13, 14, 15, 16, 17, 24, 25, 26, 27, 28, 29,
      138, 139, 140, 141, 142, 143, 150, 151, 152, 153, 154, 155, 162, 163, 164, 165, 166, 167,
    ],
    walls: [41, 42, 77, 78, 89, 90, 101, 102, 113, 114, 125, 126],
    flows: [
      [32, 44, 56, 68, 80, 92, 104],
      [133, 145, 146, 147, 148, 136, 124, 112, 100, 88, 76, 64, 52],
      [115, 116, 117, 118, 106, 94, 82, 70, 58, 46, 34, 22, 10, 11],
      [85, 73, 61, 49, 50, 38],
      [97, 98, 86, 74, 62],
      [23, 35, 47, 59, 71, 83, 95, 107, 119, 131, 130, 129, 128, 127, 126, 114, 102, 90, 78, 66, 65, 77, 89, 101, 113, 125, 137, 149, 161, 160, 159, 158, 157, 156, 144, 132, 120, 121],
      [123, 111, 99, 87, 75, 63, 51, 39, 40, 41, 53, 54, 42, 30, 18, 6, 7, 8, 9, 21, 33, 45, 57, 69, 81, 93, 105],
      [135, 134, 122, 110, 109, 108, 96, 84, 72, 60, 48, 36, 37],
      [103, 91, 79, 67, 55, 43, 31, 19, 20],
    ],
    hintOrder: [4, 3, 0, 8, 1, 7, 2, 6, 5],
    hints: 1,
    title: 'Connect the World',
    praise: 'Amazing!',
    timeLimit: 120,
    badge: 'LEGEND 12×14',
  },
];

if (typeof module !== 'undefined') module.exports = LEVELS;
