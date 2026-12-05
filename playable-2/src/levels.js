// Played in this order. All are the game's own levels, copied from Assets/Game/Levels.
// skin: see skins.js. holes: cells missing from the board. walls: pairs of neighboring cells with a wall between them.
// bridges: cells with a bridge; a crossing under one is an extra cell after the grid (see board.js). upright: bridges
// whose deck runs up and down.
// hintOrder: the order in which the hand shows the colors, the shortest ones first.
// tutorial: what the title says as the player goes, as the game's FirstGameTutorial does.
// final: the last level; after `links` pairs are joined the ad ends on the end card. badge: its kind in the game.
const LEVELS = [
  {
    // Tier_1_Beginner, Set06_09
    w: 5, h: 5,
    skin: 'planet',
    flows: [
      [0, 5, 10, 15, 20, 21],
      [23, 18, 13, 8],
      [22, 17, 12, 7, 2, 3, 4, 9, 14, 19, 24],
      [16, 11, 6, 1],
    ],
    hintOrder: [1, 3, 0, 2],
    title: 'Drag from a planet to its twin!',
    tutorial: {
      first: 'Drag from a planet to its twin!',
      next: 'Nice! Now connect the next pair',
      last: 'Last pair! Every cell must be filled',
      fill: 'Fill every empty cell to win',
    },
    praise: 'Great!',
  },
  {
    // Tier_2_Medium, pack 20 "Bridges 7x7", level 1 (Set20_01)
    w: 7, h: 7,
    skin: 'fruit',
    bridges: [11, 15],
    upright: [11, 15],
    flows: [
      [33, 34, 27, 20, 13, 6, 5, 4, 11, 18, 25],
      [46, 47, 48, 41],
      [3, 2, 1, 0, 7],
      [37, 36, 29, 28, 21, 14, 50, 16, 17, 24],
      [35, 42, 43, 44, 45, 38, 39, 40],
      [32, 31, 30, 23, 22, 15, 8, 9, 10, 49, 12, 19, 26],
    ],
    hintOrder: [1, 2, 4, 3, 0, 5],
    title: 'Paths can cross on bridges!',
    praise: 'Amazing!',
  },
  {
    // Tier_6_Legend, pack 17 "15x15", level 14 (Set17_14)
    w: 15, h: 15,
    skin: 'block',
    walls: [
      1, 16, 2, 17, 3, 18, 4, 19, 5, 20, 6, 21, 7, 22, 8, 23, 10, 25, 11, 26, 12, 27, 13, 28, 15, 16, 28, 29,
      30, 31, 43, 44, 45, 46, 58, 59, 60, 61, 73, 74, 75, 76, 88, 89, 90, 91, 103, 104, 105, 106, 118, 119,
      133, 134, 135, 136, 150, 151, 163, 164, 165, 166, 178, 179, 180, 181, 193, 194, 195, 196, 196, 211,
      197, 212, 198, 213, 199, 214, 200, 215, 201, 216, 203, 218, 204, 219, 205, 220, 206, 221, 207, 222,
      208, 209, 208, 223,
    ],
    flows: [
      [182, 183, 184, 185],
      [205, 206, 207, 208, 193, 178, 163, 148, 147, 146],
      [170, 169, 168, 167, 166, 151, 136, 121, 120, 135, 150, 165, 180, 195, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 209, 194, 179, 164, 149, 134, 119, 104, 89, 74, 59, 44, 29, 14, 13, 12, 11, 10, 9, 24, 23, 38, 53, 68, 69, 70],
      [50, 65, 80, 95, 110, 125, 140, 155, 156, 171, 186, 187, 188, 173, 174, 159, 144, 129],
      [117, 102, 87, 72, 57, 42, 41, 40],
      [8, 7, 6, 5, 4, 3, 2, 1, 0, 15, 30, 45, 60, 75, 90, 105],
      [154, 139, 138, 123, 108, 93, 78, 63, 48, 33, 18, 19, 20, 21, 22, 37, 52, 67, 82, 83, 84, 85, 86, 71, 56, 55, 54, 39],
      [17, 16, 31, 46, 61, 76, 91, 106, 107, 122, 137, 152, 153],
      [141, 126, 111, 96, 81, 66, 51, 36, 35, 34, 49, 64, 79, 94, 109, 124],
      [100, 101, 116, 131, 132, 133, 118, 103, 88, 73, 58, 43, 28, 27, 26, 25],
      [99, 98, 97, 112, 127, 142, 157, 172],
      [161, 162, 177, 192, 191, 190, 189, 204, 203, 202, 201, 200, 199, 198, 197, 196, 181],
      [158, 143, 128, 113, 114, 115, 130, 145, 160, 175, 176],
      [92, 77, 62, 47, 32],
    ],
    hintOrder: [0, 13, 4, 10, 1, 12, 7, 5, 8, 9, 11, 3, 6, 2],
    final: { links: 3 },
    badge: 'LEGEND 15×15',
    title: 'Can you beat a Legend level?',
    praise: 'Genius!',
  },
];

if (typeof module !== 'undefined') module.exports = LEVELS;
