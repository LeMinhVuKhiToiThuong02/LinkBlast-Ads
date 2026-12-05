// Run: node playable-5/test/stroke.test.js
const assert = require('assert');
const Board = require('../src/board.js');
const LEVELS = require('../src/levels.js');
const SETTINGS = require('../src/settings.js');
const Stroke = require('../src/stroke.js');
const Line = require('../src/line.js');

const EASY = require('./easy-level.js');
const BRIDGE = require('./bridge-level.js');

function setUp(level, onReject) {
  const board = new Board(level);
  const stroke = new Stroke(board, SETTINGS, onReject);
  const at = (place, dx = 0, dy = 0) => ({ x: place % level.w + 0.5 + dx, y: Math.floor(place / level.w) + 0.5 + dy });
  const reach = () => Line.reaching(board, stroke.finger, SETTINGS.cornerRoundness);
  return { board, stroke, at, reach };
}

const last = list => list[list.length - 1];

function assertNear(point, x, y, message) {
  assert.ok(Math.hypot(point.x - x, point.y - y) < 0.01, `${message}: (${point.x}, ${point.y}), not (${x}, ${y})`);
}

const LINKS = LEVELS[0];

const tests = {
  links_aJoinedColorCarriesOn_onlyIntoItsLinkedBlock() {
    const board = new Board(LINKS), stroke = new Stroke(board, SETTINGS);
    stroke.linkedTo = new Map([[15, 20], [20, 15], [24, 23], [23, 24], [16, 17], [17, 16], [5, 6], [6, 5], [13, 12], [12, 13]]);
    board.beginStroke(12);
    [11, 10, 15].forEach(cell => stroke.stepTo(cell));
    assert.ok(board.isConnected(0));
    assert.ok(!stroke.stepTo(16), 'not linked to 15');
    assert.ok(stroke.stepTo(20), 'linked to 15');
    assert.strictEqual(board.active, 1);
  },

  press_besideABlock_picksItUp() {
    const { board, stroke } = setUp(EASY);
    assert.ok(stroke.press({ x: -0.2, y: 0.5 }), 'just outside the board, beside the red block');
    assert.deepStrictEqual(board.paths[0], [0]);
  },

  press_farFromEverything_startsNothing() {
    const { stroke, at } = setUp(EASY);
    assert.ok(!stroke.press(at(12)));
  },

  drag_fingerOnTheEdge_doesNotSwitchCellsYet() {
    const { board, stroke, at } = setUp(EASY);
    stroke.press(at(16));
    stroke.dragTo(at(16, 0, -0.53));
    assert.deepStrictEqual(board.paths[3], [16]);
    stroke.dragTo(at(16, 0, -0.6));
    assert.deepStrictEqual(board.paths[3], [16, 11]);
  },

  drag_jumpingAhead_fillsTheCellsBetween() {
    const { board, stroke, at } = setUp(EASY);
    stroke.press(at(16));
    stroke.dragTo(at(1));
    assert.deepStrictEqual(board.paths[3], [16, 11, 6, 1]);
  },

  drag_backToAnEarlierCell_shortensThePath() {
    const { board, stroke, at } = setUp(EASY);
    stroke.press(at(16));
    stroke.dragTo(at(1));
    stroke.dragTo(at(11));
    assert.deepStrictEqual(board.paths[3], [16, 11]);
  },

  drag_aShortDetour_sparesAnotherPath() {
    const { board, stroke, at } = setUp({ w: 4, h: 3, flows: [[4, 7], [1, 5]] });
    board.solveColor(1);
    stroke.press(at(4));
    stroke.dragTo(at(6));
    assert.deepStrictEqual(board.paths[0], [4, 8, 9, 10, 6]);
    assert.deepStrictEqual(board.paths[1], [1, 5]);
  },

  drag_ontoAnotherColorsBlock_rejectsItOnce() {
    const rejected = [];
    const { stroke, at } = setUp(EASY, cell => rejected.push(cell));
    stroke.press(at(0));
    stroke.dragTo(at(1));
    stroke.dragTo(at(1, 0.1));
    assert.deepStrictEqual(rejected, [1]);
  },

  drag_alongTheDeck_goesOver_fromTheSide_goesUnder() {
    const { board, stroke, at } = setUp(BRIDGE);
    stroke.press(at(16));
    [15, 14, 13, 12].forEach(place => stroke.dragTo(at(place)));
    stroke.release();
    stroke.press(at(7));
    [13, 19].forEach(place => stroke.dragTo(at(place)));
    assert.deepStrictEqual(board.paths[0], [16, 15, 14, 13, 12]);
    assert.deepStrictEqual(board.paths[3], [7, 36, 19]);
    stroke.dragTo(at(13));
    assert.deepStrictEqual(board.paths[3], [7, 36], 'backs up under the bridge');
  },

  line_followsTheFinger_beforeTheNextCellIsTaken() {
    const { board, stroke, at, reach } = setUp(EASY);
    stroke.press(at(16));
    stroke.dragTo(at(16, 0, -0.4));
    assert.deepStrictEqual(board.paths[3], [16]);
    assertNear(last(reach().points), 1.5, 3.1, 'reaches as far as the finger');
  },

  line_drawsBackWithTheFinger() {
    const { stroke, at, reach } = setUp(EASY);
    stroke.press(at(16));
    stroke.dragTo(at(11));
    stroke.dragTo(at(11, 0, 0.3));
    assertNear(last(reach().points), 1.5, 2.8, 'shortened to the finger');
  },

  line_turningACorner_neverJumps() {
    const { board, stroke, at, reach } = setUp(EASY);
    stroke.press(at(0));
    stroke.dragTo(at(5));
    stroke.dragTo(at(10));
    let before = last(reach().points);
    for (let dx = 0; dx <= 1; dx += 0.02) {
      stroke.dragTo(at(10, dx));
      const now = last(reach().points);
      assert.ok(Math.hypot(now.x - before.x, now.y - before.y) < 0.08, `jumps at ${dx}`);
      before = now;
    }
    assert.deepStrictEqual(board.paths[0], [0, 5, 10, 11]);
  },

  line_towardsABlockedCell_staysInItsCell() {
    const { stroke, at, reach } = setUp(EASY);
    stroke.press(at(0));
    stroke.dragTo(at(0, 0.4));
    assert.strictEqual(reach().target, -1);
    assert.strictEqual(reach().points.length, 1);
  },

  line_reachingOntoABridge_growsOverTheDeck() {
    const { board, stroke, at, reach } = setUp(BRIDGE);
    stroke.press(at(16));
    stroke.dragTo(at(14));
    stroke.dragTo(at(14, -0.54));
    const { points, target } = reach();
    assert.strictEqual(target, 13);
    const over = Line.onCell(board, points, 13);
    assertNear(over[0], 2, 2.5, 'starts at the edge of the bridge');
    assertNear(last(over), 1.96, 2.5, 'ends at the finger');
  },

  drag_throughAWall_goesAroundIt() {
    const { board, stroke, at, reach } = setUp({ w: 2, h: 2, walls: [0, 1], flows: [[0, 2, 3, 1]] });
    stroke.press(at(0));
    stroke.dragTo(at(0, 0.45));
    assert.strictEqual(reach().target, -1, 'the line does not reach into the wall');
    stroke.dragTo(at(1));
    assert.deepStrictEqual(board.paths[0], [0, 2, 3, 1]);
  },

  line_beside_leavesTheLineItself() {
    const points = [{ x: 0, y: 0 }, { x: 1, y: 0 }];
    Line.beside(points, 0).reverse();
    assert.deepStrictEqual(points[0], { x: 0, y: 0 });
  },

  line_scatter_startsAtTheEnd_andRepeats_aroundABend() {
    const points = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }];
    const found = Line.scatter(points, [{ along: 0.25, across: 0 }], 1);
    assert.strictEqual(found.length, 2);
    assertNear(found[0], 1, 0.75, 'first, near the end');
    assertNear(found[1], 0.75, 0, 'again, past the bend');
  },

  line_beside_isOnTheRightOfItsWay() {
    const [a, b] = Line.beside([{ x: 0, y: 0 }, { x: 1, y: 0 }], 0.1);
    assertNear(a, 0, 0.1, 'start');
    assertNear(b, 1, 0.1, 'end');
  },

  line_reachingUnderABridge_isNotOverIt() {
    const { stroke, at, reach } = setUp(BRIDGE);
    stroke.press(at(7));
    stroke.dragTo(at(7, 0, 0.5));
    assert.strictEqual(reach().target, 36);
  },
};

for (const [name, run] of Object.entries(tests)) {
  run();
  console.log('ok', name);
}
