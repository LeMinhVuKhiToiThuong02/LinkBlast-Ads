// Turns a finger's moves into strokes, ported from the game's BoardInput.cs and StrokeRouter.cs. The rules stay in
// Board; what is here is the leniency that makes a finger feel accurate: it may start beside a block, wobble across a
// cell's edge, cut a corner or jump ahead. Points are in cells: the middle of the top-left cell is (0.5, 0.5).
class Stroke {
  // onReject(cell): the rules refused that cell; called once while the finger rests there.
  constructor(board, settings, onReject = () => {}) {
    this.board = board;
    this.settings = settings;
    this.onReject = onReject;
    this.finger = null;
    this.lastRejected = -1;
  }

  center(cell) {
    const place = this.board.placeOf(cell), w = this.board.w;
    return { x: place % w + 0.5, y: Math.floor(place / w) + 0.5 };
  }

  // Returns whether a stroke started.
  press(point) {
    this.board.endStroke();
    this.lastRejected = -1;
    this.finger = point;
    const cell = this.startCellAt(point);
    return cell >= 0 && this.board.beginStroke(cell);
  }

  dragTo(point) {
    if (this.board.active < 0) return;
    this.finger = point;
    const end = this.end(), target = this.crossingFrom(end, this.nearestPlace(point));
    if (target === end || !this.hasLeftFor(end, target)) return;
    if (this.path().includes(target)) this.board.extendTo(target); // Back along the path: it is shortened to there.
    else {
      const route = this.findRoute(target);
      if (route) route.every(cell => this.stepTo(cell));
      else this.walkTowards(target);
    }
  }

  release() {
    this.board.endStroke();
    this.finger = null;
  }

  path() {
    return this.board.paths[this.board.active];
  }

  end() {
    const path = this.path();
    return path[path.length - 1];
  }

  distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  // The touched cell, else the nearest one within reach that has a block or a path.
  startCellAt(point) {
    const { board } = this;
    const canStart = cell => board.endpoint[cell] >= 0 || board.owner[cell] >= 0;
    const x = Math.floor(point.x), y = Math.floor(point.y);
    if (x >= 0 && y >= 0 && x < board.w && y < board.h && canStart(y * board.w + x)) return y * board.w + x;
    let nearest = -1, nearestDistance = Infinity;
    for (let cell = 0; cell < board.cellCount; cell++) {
      if (!canStart(cell)) continue;
      const distance = this.distance(point, this.center(cell));
      if (distance > this.settings.startReach || distance >= nearestDistance) continue;
      nearestDistance = distance;
      nearest = cell;
    }
    return nearest;
  }

  nearestPlace(point) {
    const { w, h } = this.board;
    const x = Math.max(0, Math.min(w - 1, Math.floor(point.x))), y = Math.max(0, Math.min(h - 1, Math.floor(point.y)));
    return y * w + x;
  }

  // At a bridge the finger means the crossing the path is on already (it is backing up), else the one its end leads
  // into: over the deck when the path comes along it, under it when from the side.
  crossingFrom(end, place) {
    const [over, under] = this.board.cellsAt(place);
    if (under === undefined || this.path().includes(over)) return over;
    return this.path().includes(under) || this.board.neighbors[end].includes(under) ? under : over;
  }

  // Without this margin a finger resting on the edge between two cells makes the path flicker.
  hasLeftFor(end, target) {
    const toEnd = this.distance(this.finger, this.center(end));
    return toEnd - this.distance(this.finger, this.center(target)) > this.settings.switchMargin;
  }

  // The shortest way; a slightly longer one when it leaves the other paths alone. None when it is much longer than the
  // finger's own jump (it would run around half the board): the path waits.
  findRoute(target) {
    const shortest = this.search(target, true);
    if (!shortest) return null;
    const jump = this.distance(this.center(this.end()), this.center(target));
    if (shortest.length > Math.ceil(jump * 2) + 2) return null;
    const sparing = this.search(target, false);
    return sparing && sparing.length <= shortest.length + this.settings.detourToSparePaths ? sparing : shortest;
  }

  // Breadth first, never over the active path or through a block. Of two ways around a corner the one on the finger's
  // side wins.
  search(target, crossOtherPaths) {
    const { board } = this, start = this.end(), cameFrom = new Map([[start, start]]), open = [start];
    const canRunThrough = cell => board.endpoint[cell] < 0
      && (board.owner[cell] < 0 || (crossOtherPaths && board.owner[cell] !== board.active));
    const toFinger = cell => this.distance(this.finger, this.center(cell));
    while (open.length && !cameFrom.has(target)) {
      const cell = open.shift();
      for (const next of board.neighbors[cell].slice().sort((a, b) => toFinger(a) - toFinger(b))) {
        if (cameFrom.has(next) || (next !== target && !canRunThrough(next))) continue;
        cameFrom.set(next, cell);
        open.push(next);
      }
    }
    if (!cameFrom.has(target)) return null;
    const route = [];
    for (let cell = target; cell !== start; cell = cameFrom.get(cell)) route.unshift(cell);
    return route;
  }

  // Without a route the path still creeps as near as it gets.
  walkTowards(target) {
    const goal = this.center(target);
    const toGoal = cell => this.distance(this.center(cell), goal);
    for (let current = this.end(); current !== target;) {
      const next = this.board.neighbors[current].slice().sort((a, b) => toGoal(a) - toGoal(b))[0];
      if (toGoal(next) >= toGoal(current) || !this.stepTo(next)) return;
      current = next;
    }
  }

  // False when the stroke cannot go on from there.
  stepTo(cell) {
    const step = this.board.extendTo(cell);
    if (step === 'blocked') {
      if (this.carryOnInto(cell)) return true;
      if (cell !== this.lastRejected) this.onReject(cell);
      this.lastRejected = cell;
    }
    if (step !== 'extended' && step !== 'retracted') return false;
    this.lastRejected = -1;
    return true;
  }

  // A stroke that has just joined its color carries on into a neighboring block whose color is not joined yet.
  carryOnInto(cell) {
    const { board } = this, next = board.endpoint[cell];
    if (next < 0 || board.isConnected(next) || !board.isConnected(board.active)) return false;
    // On a Links level only into the block linked to the joined color's end.
    if (this.linkedTo && this.linkedTo.get(this.end()) !== cell) return false;
    board.endStroke();
    return board.beginStroke(cell);
  }
}

if (typeof module !== 'undefined') module.exports = Stroke;
