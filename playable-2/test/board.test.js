// Run: node playable-2/test/board.test.js
const assert = require('assert');
const Board = require('../src/board.js');
const LEVELS = require('../src/levels.js');
const SKINS = require('../src/skins.js');
const fs = require('fs');
const path = require('path');
const BRIDGE = require('./bridge-level.js');

function draw(board, cells) {
  assert.ok(board.beginStroke(cells[0]), `starts at ${cells[0]}`);
  for (const cell of cells.slice(1)) assert.strictEqual(board.extendTo(cell), 'extended', `goes to ${cell}`);
  board.endStroke();
}

const tests = {
  everyLevel_drawnAsItsSolution_isSolved() {
    for (const level of [...LEVELS, BRIDGE]) {
      const board = new Board(level);
      level.flows.forEach(cells => draw(board, cells));
      assert.ok(board.solved);
      assert.ok(level.flows.every((_, color) => board.matchesSolution(color)));
    }
  },

  everyPlayedLevel_hintsCoverEveryColorOnce() {
    for (const level of LEVELS)
      assert.deepStrictEqual([...level.hintOrder].sort((a, b) => a - b), level.flows.map((_, color) => color));
  },

  everyLevel_itsSkinHasAColorAndAPictureForEachFlow() {
    for (const level of LEVELS) {
      const skin = SKINS[level.skin];
      assert.ok(level.flows.length <= skin.colors.length);
      for (const list of [skin.pictures, skin.nodes]) assert.ok(!list || level.flows.length <= list.length);
    }
  },

  everySkin_itsPicturesExist() {
    for (const { fill, node, shine, particle, base, baseShine, neck, pictures = [], nodes = [], symbols } of Object.values(SKINS)) {
      assert.ok(particle && (node || nodes.length));
      const names = [fill, node, shine, particle, base, baseShine, neck, ...pictures, ...nodes, ...[...Array(symbols).keys()].map(i => 'symbol' + i)];
      for (const name of names.filter(Boolean))
        assert.ok(fs.existsSync(path.join(__dirname, '../src', name + '.png')), name);
    }
  },

  levels_useTheirSkins() {
    assert.deepStrictEqual(LEVELS.map(level => level.skin), ['planet', 'fruit', 'block']);
  },

  onlyTheFirstLevel_teaches_andOnlyTheLast_endsAfter3Links() {
    assert.deepStrictEqual(LEVELS.map(level => Boolean(level.tutorial)), [true, false, false]);
    assert.deepStrictEqual(LEVELS.map(level => level.final && level.final.links), [undefined, undefined, 3]);
    assert.deepStrictEqual([LEVELS[2].w, LEVELS[2].h], [15, 15]);
  },

  bridgeLevel_hasItsBridges() {
    assert.deepStrictEqual(LEVELS[1].bridges, [11, 15]);
  },

  everyLevel_isFullyCovered_butForItsHoles() {
    for (const level of LEVELS) {
      // A bridge is crossed twice: the crossing under it is an extra cell.
      const cells = level.flows.flat(), holes = level.holes || [], count = level.w * level.h + (level.bridges || []).length;
      assert.strictEqual(cells.length + holes.length, count);
      assert.strictEqual(new Set([...cells, ...holes]).size, count);
    }
  },

  hole_cannotBeEntered_andNeedsNoPath() {
    const board = new Board({ w: 2, h: 2, holes: [3], flows: [[1, 0, 2]] });
    board.beginStroke(1);
    assert.strictEqual(board.extendTo(3), 'none');
    board.extendTo(0);
    board.extendTo(2);
    board.endStroke();
    assert.ok(board.solved);
  },

  wall_cannotBeCrossed_fromEitherSide() {
    for (const [from, to] of [[0, 1], [1, 0]]) {
      const board = new Board({ w: 2, h: 2, walls: [0, 1], flows: [[0, 2, 3, 1]] });
      board.beginStroke(from);
      assert.strictEqual(board.extendTo(to), 'none');
    }
  },

  noSolution_crossesAWall() {
    const { walls, flows } = LEVELS[2];
    assert.ok(walls.length > 0);
    const steps = new Set(flows.flatMap(cells => cells.slice(1).flatMap((cell, i) => [`${cells[i]}-${cell}`, `${cell}-${cells[i]}`])));
    for (let i = 0; i < walls.length; i += 2) assert.ok(!steps.has(`${walls[i]}-${walls[i + 1]}`));
  },

  bridge_twoColorsCross_withoutCuttingEachOther() {
    const board = new Board(BRIDGE);
    draw(board, BRIDGE.flows[0]);
    draw(board, BRIDGE.flows[3]);
    assert.ok(board.isConnected(0) && board.isConnected(3));
    assert.deepStrictEqual([board.owner[13], board.owner[36]], [0, 3]);
  },

  bridge_cannotBeTurnedOn() {
    const board = new Board(BRIDGE);
    board.beginStroke(16);
    [15, 14, 13].forEach(cell => board.extendTo(cell));
    assert.strictEqual(board.extendTo(7), 'none');
    assert.strictEqual(board.extendTo(19), 'none');
  },

  crossingAPath_cutsIt_andBackingOffRestoresIt() {
    const board = new Board(LEVELS[0]);
    draw(board, [16, 11, 6, 1]);
    board.beginStroke(0);
    board.extendTo(5);
    board.extendTo(6);
    assert.deepStrictEqual(board.paths[3], [16, 11]);
    assert.strictEqual(board.extendTo(5), 'retracted');
    assert.deepStrictEqual(board.paths[3], [16, 11, 6, 1]);
  },

  anotherColorsEndpoint_blocks() {
    const board = new Board(LEVELS[0]);
    board.beginStroke(0);
    assert.strictEqual(board.extendTo(1), 'blocked');
  },

  allConnectedWithEmptyCells_isNotSolved() {
    const board = new Board({ w: 2, h: 2, flows: [[0, 2, 3, 1]] });
    board.beginStroke(0);
    board.extendTo(1);
    board.endStroke();
    assert.ok(board.allConnected);
    assert.ok(!board.solved);
  },
};

for (const [name, run] of Object.entries(tests)) {
  run();
  console.log('ok', name);
}
