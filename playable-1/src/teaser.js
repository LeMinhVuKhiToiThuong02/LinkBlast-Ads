// The teaser's board plays by itself, over and over: it rests empty, the paths of the level's real solution run out one
// after another, it gets stuck on the colors in `unsolved` (how far each one gets), and the paths draw back.
// No drawing in here.
const Teaser = (function () {
  const clamp = t => Math.max(0, Math.min(1, t));
  const ease = t => t * t * (3 - 2 * t);

  // When each part of a round ends, in seconds from its start.
  function ends(level, timing) {
    const rest = timing.rest;
    const draw = rest + (level.flows.length - 1) * timing.stagger + timing.draw;
    const stuck = draw + timing.stuck;
    return { rest, draw, stuck, undo: stuck + timing.undo };
  }

  // `seconds` since the teaser opened. round: how many are over. phase: 'rest', 'draw', 'stuck' or 'undo'.
  // shares: how much of each color's path is drawn, 0 to 1.
  function at(level, timing, seconds) {
    const end = ends(level, timing);
    const round = Math.floor(seconds / end.undo), t = seconds - round * end.undo;
    const phase = ['rest', 'draw', 'stuck', 'undo'].find(name => t < end[name]) || 'undo';
    const left = 1 - ease(clamp((t - end.stuck) / timing.undo));
    const shares = level.flows.map((_, color) => {
      const goal = color in level.unsolved ? level.unsolved[color] : 1;
      return goal * ease(clamp((t - end.rest - color * timing.stagger) / timing.draw)) * left;
    });
    return { round, phase, shares };
  }

  // The cells a path covers when that much of it is drawn: a cell counts once the line is halfway into it.
  function covered(cells, share) {
    return share <= 0 ? [] : cells.slice(0, Math.floor(share * (cells.length - 1) + 0.5) + 1);
  }

  return { at, ends, covered };
})();

if (typeof module !== 'undefined') module.exports = Teaser;
