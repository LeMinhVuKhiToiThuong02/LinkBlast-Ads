// Played in this order. All are the game's own levels, copied from Assets/Game/Levels.
// skin: see skins.js. holes: cells missing from the board. walls: pairs of neighboring cells with a wall between them.
// hintOrder: the order in which the hand shows the colors, the simplest ones first.
// teaser: shown but not played, with an invitation to get the game. The ad ends on it, also when the player stops or
// takes long, so it comes last. Its board plays by itself: unsolved is how far the colors get that it fails on, see
// teaser.js. badge: what kind of level it is (its difficulty in the game).
const LEVELS = [
  {
    // Tier_1_Beginner, Set06_09
    w: 5, h: 5,
    skin: 'flag',
    flows: [
      [0, 5, 10, 15, 20, 21],
      [23, 18, 13, 8],
      [22, 17, 12, 7, 2, 3, 4, 9, 14, 19, 24],
      [16, 11, 6, 1],
    ],
    hintOrder: [1, 3, 0, 2],
    title: 'Connect the matching flags!',
    praise: 'Great!',
  },
  {
    // Tier_2_Medium, Set49_19
    w: 7, h: 7,
    skin: 'planet',
    walls: [
      1, 8, 2, 9, 3, 10, 4, 11, 7, 8, 12, 13, 14, 15, 19, 20,
      26, 27, 28, 29, 33, 34, 35, 36, 36, 43, 37, 44, 38, 45, 39, 46,
    ],
    flows: [
      [15, 8, 9, 10, 11, 12, 19],
      [23, 22, 21, 28, 35, 42, 43, 44, 45],
      [32, 31, 30],
      [29, 36, 37, 38, 39],
      [18, 17, 16],
      [14, 7, 0, 1, 2, 3, 4, 5, 6, 13, 20, 27, 34, 41, 48, 47, 46],
      [40, 33, 26, 25, 24],
    ],
    hintOrder: [2, 4, 3, 6, 0, 1, 5],
    title: 'Find a way around the walls!',
    praise: 'Amazing!',
  },
  {
    // Tier_5_Master, Set13_30: Master, Pack 13, Level 30
    w: 14, h: 18,
    skin: 'neon',
    holes: [
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 19, 20,
      21, 27, 28, 29, 30, 31, 41, 42, 43, 44, 55, 56, 57, 58, 69, 70, 71, 72,
      83, 84, 85, 86, 97, 98, 99, 100, 111, 112, 125, 126, 139, 140, 153, 167, 180, 181,
      182, 196, 200, 210, 214, 224, 228, 237, 238, 239, 240, 241, 242, 251,
    ],
    flows: [
      [212, 198, 184, 170],
      [93, 79, 65, 51, 37, 38, 39, 53],
      [35, 49, 63, 77, 91, 105, 119, 133, 147, 161, 175, 189, 203, 217, 218, 232],
      [129, 115, 101, 87, 73, 59, 45, 46, 47, 61, 75, 89, 103, 117, 131, 145, 159, 173, 187, 201, 215, 229, 243, 244, 245, 246, 247, 233, 219, 205, 191, 177, 163, 149, 135, 121, 107, 108, 94, 80, 66, 52],
      [235, 221, 207, 193, 179, 165, 166, 152, 138, 124, 110, 96, 82, 68, 54, 40, 26, 25, 24, 23, 22, 36, 50, 64, 78, 92, 106, 120, 134, 148, 162, 176, 190, 204],
      [32, 33, 34, 48, 62, 76, 90, 104, 118, 132, 146, 160, 174, 188, 202, 216, 230, 231],
      [114, 113, 127, 141, 155, 156],
      [194, 208, 222, 236, 250, 249, 248, 234, 220, 206, 192, 178, 164, 150, 151],
      [122, 136, 137],
      [128, 142, 143, 157, 171, 185, 199, 213, 227, 226, 225, 211, 197, 183, 169, 168, 154],
      [186, 172, 158, 144, 130, 116, 102, 88, 74, 60],
      [223, 209, 195],
      [18, 17, 16],
      [123, 109, 95, 81, 67],
    ],
    teaser: true,
    unsolved: { 4: 0.45, 9: 0.55 },
    badge: 'MASTER 14×18',
    praise: 'So close!',
    title: 'Can you solve this?',
    invite: 'Download the game and try it!',
  },
];

if (typeof module !== 'undefined') module.exports = LEVELS;
