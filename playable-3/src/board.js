// Puzzle rules, ported from the game's Board.cs (Assets/Game/Scripts/Gameplay/Board.cs): no drawing in here, so it can
// be tested with Node. Cells are indexed row by row from the top-left. A bridge cell is crossed twice: its own index is
// the crossing over the deck, and the crossing under it is an extra cell numbered after the grid (w * h + k).
class Board {
  // walls is flat: one pair of neighboring cells per wall that paths cannot cross.
  // holes are cells missing from the board.
  constructor({ w, h, flows, holes = [], walls = [], bridges = [], upright = [] }) {
    this.w = w;
    this.h = h;
    this.gridCount = w * h;
    this.cellCount = this.gridCount + bridges.length;
    this.bridges = bridges;
    this.upright = upright;
    this.holes = new Set(holes);
    this.playableCount = this.cellCount - this.holes.size;
    this.solution = flows;
    this.paths = flows.map(() => []);
    this.active = -1;
    this.strokeStart = null;
    this.endpoint = new Array(this.cellCount).fill(-1);
    flows.forEach((cells, color) => {
      this.endpoint[cells[0]] = color;
      this.endpoint[cells[cells.length - 1]] = color;
    });
    this.walls = [];
    for (let i = 0; i < walls.length; i += 2) this.walls.push([walls[i], walls[i + 1]]);
    this.neighbors = this.gridNeighbors();
    this.walls.forEach(([a, b]) => this.separate(a, b));
    this.addBridges();
    this.updateOwners();
  }

  // Where a cell stands on the grid: for a crossing under a bridge, the bridge's place.
  placeOf(cell) {
    return cell < this.gridCount ? cell : this.bridges[cell - this.gridCount];
  }

  // The cells at a place: two for a bridge (over, then under), one otherwise.
  cellsAt(place) {
    const k = this.bridges.indexOf(place);
    return k < 0 ? [place] : [place, this.gridCount + k];
  }

  isConnected(color) {
    const path = this.paths[color];
    return path.length >= 2 && this.endpoint[path[path.length - 1]] === color;
  }

  get allConnected() {
    return this.paths.every((_, color) => this.isConnected(color));
  }

  get coveredCount() {
    return this.owner.filter(color => color >= 0).length;
  }

  get solved() {
    return this.allConnected && this.coveredCount === this.playableCount;
  }

  // Whether a color is drawn the way the level's solution has it, from either end.
  matchesSolution(color) {
    const path = this.paths[color], wanted = this.solution[color];
    if (path.length !== wanted.length) return false;
    return path.every((cell, i) => cell === wanted[i]) || path.every((cell, i) => cell === wanted[wanted.length - 1 - i]);
  }

  // Starts from an endpoint (that color starts over) or from a cell of a path (cut back to there).
  beginStroke(cell) {
    if (this.active >= 0) return false;
    const isEndpoint = this.endpoint[cell] >= 0;
    const color = isEndpoint ? this.endpoint[cell] : this.owner[cell];
    if (color < 0) return false;
    this.strokeStart = this.paths.map(path => path.slice());
    const path = this.paths[color];
    if (isEndpoint) this.paths[color] = [cell];
    else path.length = path.indexOf(cell) + 1;
    this.active = color;
    this.updateOwners();
    return true;
  }

  // Moves the active path one cell: 'extended', 'retracted', 'blocked' or 'none'.
  extendTo(cell) {
    if (this.active < 0) return 'none';
    const path = this.paths[this.active];
    const last = path[path.length - 1];
    if (cell === last) return 'none';
    const at = path.indexOf(cell);
    let step = 'retracted';
    if (at >= 0) path.length = at + 1;
    else {
      if (!this.neighbors[last].includes(cell)) return 'none';
      if (this.isConnected(this.active)) return 'blocked';
      if (this.endpoint[cell] >= 0 && this.endpoint[cell] !== this.active) return 'blocked';
      path.push(cell);
      step = 'extended';
    }
    this.cutCrossedPaths();
    this.updateOwners();
    return step;
  }

  endStroke() {
    if (this.active < 0) return;
    if (this.paths[this.active].length < 2) this.paths[this.active] = [];
    this.active = -1;
    this.strokeStart = null;
    this.updateOwners();
  }

  // Draws a color as the solution has it.
  solveColor(color) {
    this.paths[color] = this.solution[color].slice();
    this.updateOwners();
  }

  // Recomputed from the stroke's start, so a path that was cut grows back when the active one backs off it.
  cutCrossedPaths() {
    const active = this.paths[this.active];
    this.strokeStart.forEach((original, color) => {
      if (color === this.active) return;
      let keep = original.findIndex(cell => active.includes(cell));
      if (keep < 0) keep = original.length;
      this.paths[color] = keep < 2 ? [] : original.slice(0, keep);
    });
  }

  updateOwners() {
    this.owner = new Array(this.cellCount).fill(-1);
    this.paths.forEach((path, color) => path.forEach(cell => { this.owner[cell] = color; }));
  }

  gridNeighbors() {
    const all = [];
    for (let cell = 0; cell < this.gridCount; cell++) {
      const x = cell % this.w, y = Math.floor(cell / this.w), near = [];
      if (y > 0) near.push(cell - this.w);
      if (x > 0) near.push(cell - 1);
      if (x < this.w - 1) near.push(cell + 1);
      if (y < this.h - 1) near.push(cell + this.w);
      all.push(this.holes.has(cell) ? [] : near.filter(other => !this.holes.has(other)));
    }
    return all;
  }

  separate(a, b) {
    this.neighbors[a] = this.neighbors[a].filter(cell => cell !== b);
    this.neighbors[b] = this.neighbors[b].filter(cell => cell !== a);
  }

  // The bridge keeps the neighbors its deck runs to; the crossing under it takes the other two.
  addBridges() {
    this.bridges.forEach((bridge, k) => {
      const under = this.gridCount + k;
      const across = [bridge - 1, bridge + 1], upDown = [bridge - this.w, bridge + this.w];
      const isUpright = this.upright.includes(bridge);
      const sides = isUpright ? across : upDown;
      this.neighbors[bridge] = isUpright ? upDown : across;
      this.neighbors[under] = sides;
      sides.forEach(side => {
        const near = this.neighbors[side];
        near[near.indexOf(bridge)] = under;
      });
    });
  }
}

if (typeof module !== 'undefined') module.exports = Board;
