// Run: node playable/google-ads/test/teaser.test.js
const assert = require('assert');
const LEVELS = require('../src/levels.js');
const SETTINGS = require('../src/settings.js');
const Teaser = require('../src/teaser.js');

const level = LEVELS[LEVELS.length - 1];
const timing = SETTINGS.teaser;
const end = Teaser.ends(level, timing);
const cellCount = level.flows.flat().length;
const at = seconds => Teaser.at(level, timing, seconds);
const cellsAt = seconds => at(seconds).shares.flatMap((share, color) => Teaser.covered(level.flows[color], share));

const tests = {
  opens_empty() {
    assert.strictEqual(at(0).phase, 'rest');
    assert.strictEqual(cellsAt(0).length, 0);
  },

  stuck_mostFilled_butNeverSolved() {
    const { phase, shares } = at((end.draw + end.stuck) / 2);
    assert.strictEqual(phase, 'stuck');
    const filled = cellsAt((end.draw + end.stuck) / 2).length / cellCount;
    assert.ok(filled > 0.8 && filled < 0.95, `${filled}`);
    const unfinished = shares.map((share, color) => (share < 1 ? color : -1)).filter(color => color >= 0);
    assert.deepStrictEqual(unfinished, Object.keys(level.unsolved).map(Number));
  },

  always_noCellIsCoveredTwice_andTheBoardIsNeverFull() {
    for (let t = 0; t < end.undo; t += 0.05) {
      const cells = cellsAt(t);
      assert.strictEqual(new Set(cells).size, cells.length);
      assert.ok(cells.length < cellCount);
    }
  },

  always_pathsMoveSmoothly_alsoIntoTheNextRound() {
    let before = at(0).shares;
    for (let t = 0; t < end.undo * 1.5; t += 1 / 60) {
      const now = at(t).shares;
      now.forEach((share, color) => assert.ok(Math.abs(share - before[color]) < 0.06, `color ${color} jumps at ${t}`));
      before = now;
    }
  },

  nextRound_startsEmptyAgain() {
    const next = at(end.undo + 0.01);
    assert.deepStrictEqual([next.round, next.phase], [1, 'rest']);
    assert.ok(next.shares.every(share => share === 0));
  },

  unsolvedColors_exist() {
    const colors = Object.keys(level.unsolved).map(Number);
    assert.ok(colors.length > 0 && colors.every(color => color < level.flows.length));
  },
};

for (const [name, run] of Object.entries(tests)) {
  run();
  console.log('ok', name);
}
