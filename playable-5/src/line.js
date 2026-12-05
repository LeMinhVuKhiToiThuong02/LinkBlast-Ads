// The shape of a path, ported from the game's BoardView.cs: straight from edge to edge, round at the turns, and its end
// running after the finger between the rules' steps. Points are in cells, as in Stroke.
const Line = (function () {
  const BEND_STEPS = 16;
  // The sine of the angle off straight on under which a reaching line still runs straight.
  const STRAIGHT = 0.3;

  const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  const scale = (a, s) => ({ x: a.x * s, y: a.y * s });
  const lerp = (a, b, t) => add(a, scale(sub(b, a), t));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const cross = (a, b) => a.x * b.y - a.y * b.x;

  function center(board, cell) {
    const place = board.placeOf(cell);
    return { x: place % board.w + 0.5, y: Math.floor(place / board.w) + 0.5 };
  }

  function edge(board, a, b) {
    return lerp(center(board, a), center(board, b), 0.5);
  }

  function push(points, point) {
    if (!points.length || distance(points[points.length - 1], point) > 1e-4) points.push(point);
  }

  function through(board, path, roundness) {
    const points = [];
    path.forEach((cell, i) => {
      const middle = center(board, cell), isLast = i === path.length - 1;
      if (i > 0) push(points, edge(board, path[i - 1], cell));
      if (i === 0 || isLast) push(points, middle);
      else {
        const entry = edge(board, path[i - 1], cell), exit = edge(board, cell, path[i + 1]);
        pushBend(points, lerp(middle, entry, roundness), middle, lerp(middle, exit, roundness));
      }
    });
    return points;
  }

  // A quarter circle as a rational Bezier curve (weight cos 45 degrees on the corner).
  function pushBend(points, from, corner, to) {
    push(points, from);
    if (Math.abs(cross(sub(corner, from), sub(to, corner))) > 1e-6) {
      for (let step = 1; step < BEND_STEPS; step++) {
        const t = step / BEND_STEPS;
        const a = (1 - t) * (1 - t), b = 2 * Math.SQRT1_2 * t * (1 - t), c = t * t;
        push(points, scale(add(add(scale(from, a), scale(corner, b)), scale(to, c)), 1 / (a + b + c)));
      }
    }
    push(points, to);
  }

  // The line of the color being drawn, its end following the finger: on towards the free neighbor the finger is heading
  // for, or back along the last stretch. `target` is the cell it reaches into, -1 for none.
  function reaching(board, finger, roundness) {
    const path = board.paths[board.active], points = through(board, path, roundness);
    if (!finger || !path.length || board.isConnected(board.active)) return { points, target: -1 };
    const end = path[path.length - 1], previous = path.length > 1 ? path[path.length - 2] : -1;
    const middle = center(board, end), lead = sub(finger, middle);
    let toward = -1, share = 0; // How far towards that neighbor the finger is, 1 being its center.
    for (const next of board.neighbors[end]) {
      if (next !== previous && !isOpen(board, next)) continue;
      const step = sub(center(board, next), middle);
      const along = lead.x * step.x + lead.y * step.y;
      if (along <= share) continue;
      share = along;
      toward = next;
    }
    if (toward < 0) return { points, target: -1 };
    if (toward === previous) {
      // Back only to the edge: past it the rules have taken the cell off the path already.
      return { points: cutOffEnd(points, Math.min(share, 0.5)), target: -1 };
    }
    return { points: reachOn(board, path, points, toward, Math.min(share, 1), roundness), target: toward };
  }

  function isOpen(board, cell) {
    return board.owner[cell] < 0 && (board.endpoint[cell] < 0 || board.endpoint[cell] === board.active);
  }

  // Runs the way the path will run once the finger gets there. Turning off, it bends round gradually, so the line jumps
  // neither when it starts to turn nor when the turn becomes real. `reach` is also how far along it has got, in cells.
  function reachOn(board, path, points, toward, reach, roundness) {
    const end = path[path.length - 1];
    const middle = center(board, end), exit = edge(board, end, toward);
    let pastCorner = 0; // Where on the way to the edge the line comes out of the corner.
    if (path.length > 1) {
      const entry = edge(board, path[path.length - 2], end);
      const incoming = scale(sub(middle, entry), 2), outgoing = scale(sub(exit, middle), 2);
      if (Math.abs(cross(incoming, outgoing)) > STRAIGHT) {
        const turned = Math.min(reach / (0.5 * roundness), 1);
        points.pop(); // The corner at the center.
        pushArcAside(points, middle, scale(sub(entry, middle), roundness), scale(sub(exit, middle), roundness), turned);
        if (turned < 1) return points;
        pastCorner = 0.5 * roundness;
      }
    }
    const start = points.length - 1;
    const ahead = [points[start], exit, center(board, toward)];
    return points.slice(0, start).concat(cutAfter(ahead, reach - pastCorner));
  }

  // The path's corner, taken `turned` of the way: from nothing (still straight into the center) to all of it.
  function pushArcAside(points, middle, back, aside, turned) {
    const angle = Math.acos(1 - turned);
    const pivot = add(add(middle, scale(back, Math.sin(angle))), aside);
    const steps = Math.max(2, Math.ceil(BEND_STEPS * angle / (Math.PI / 2)));
    for (let step = 0; step <= steps; step++) {
      const swept = angle * step / steps;
      push(points, sub(sub(pivot, scale(aside, Math.cos(swept))), scale(back, Math.sin(swept))));
    }
  }

  // The first `length` of a line.
  function cutAfter(points, length) {
    const kept = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const step = distance(points[i - 1], points[i]);
      if (step >= length) {
        if (length > 1e-4) kept.push(lerp(points[i - 1], points[i], length / step));
        return kept;
      }
      kept.push(points[i]);
      length -= step;
    }
    return kept;
  }

  function lengthOf(points) {
    return points.reduce((sum, point, i) => (i ? sum + distance(points[i - 1], point) : 0), 0);
  }

  function cutOffEnd(points, length) {
    return cutAfter(points, Math.max(0, lengthOf(points) - length));
  }

  // The same line moved `by` to the right of where it is heading.
  function beside(points, by) {
    if (!by) return points.slice();
    return points.map((point, i) => {
      const heading = sub(points[Math.min(i + 1, points.length - 1)], points[Math.max(i - 1, 0)]);
      const length = Math.hypot(heading.x, heading.y) || 1;
      return { x: point.x - heading.y / length * by, y: point.y + heading.x / length * by };
    });
  }

  // Where marks lie along a line, from its end back, again every `period`. A mark is `along` the line and `across`
  // it, and is given back with its place. Marks are sorted by `along`.
  function scatter(points, marks, period) {
    const back = points.slice().reverse(), length = lengthOf(back), found = [];
    let segment = 1, walked = 0;
    for (let start = 0; start < length; start += period) {
      for (const mark of marks) {
        const at = start + mark.along;
        if (at > length) return found;
        while (segment < back.length - 1 && walked + distance(back[segment - 1], back[segment]) < at) {
          walked += distance(back[segment - 1], back[segment]);
          segment++;
        }
        const from = back[segment - 1], way = sub(back[segment], from), step = Math.hypot(way.x, way.y);
        const point = lerp(from, back[segment], (at - walked) / step);
        found.push({ x: point.x - way.y / step * mark.across, y: point.y + way.x / step * mark.across, mark });
      }
    }
    return found;
  }

  // The part of a line that lies on the cell at `place` (Liang-Barsky); it runs straight over a bridge, so in one piece.
  function onCell(board, points, place) {
    const middle = center(board, place), inside = [];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], d = sub(points[i], a);
      let enter = 0, leave = 1, outside = false;
      const sides = [
        [-d.x, a.x - (middle.x - 0.5)], [d.x, middle.x + 0.5 - a.x],
        [-d.y, a.y - (middle.y - 0.5)], [d.y, middle.y + 0.5 - a.y],
      ];
      for (const [p, q] of sides) {
        if (Math.abs(p) < 1e-9) outside = outside || q < 0;
        else if (p < 0) enter = Math.max(enter, q / p);
        else leave = Math.min(leave, q / p);
      }
      if (outside || enter >= leave) continue;
      push(inside, add(a, scale(d, enter)));
      push(inside, add(a, scale(d, leave)));
    }
    return inside;
  }

  return { through, reaching, cutAfter, lengthOf, beside, scatter, onCell };
})();

if (typeof module !== 'undefined') module.exports = Line;
