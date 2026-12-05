(function () {
  'use strict';

  const S = SETTINGS;

  const $ = id => document.getElementById(id);
  const canvas = $('stage'), ctx = canvas.getContext('2d');
  const images = {}, tinted = {};

  let board, stroke, level, skin, levelIndex = -1;
  let view = { x: 0, y: 0, cell: 1 };
  let time = 0, lastFrame = 0;
  let touched = false, firstTouchAt = 0, lastInputAt = 0, pointer = null;
  let locked = true, hint = null;
  // When each cell, each color's blocks and each refused block last started to move.
  let cellPopAt = [], nodePopAt = [], shakeAt = [], particles = [], laterCalls = [];
  // What the last refresh showed, to see what changed.
  let shownOwner = [], shownConnected = [], shownActive = -1;
  // The pairs joined on the final level, and the blocks floating by behind the end card once the ad is over.
  let linked = new Set(), ended = false, floating = [];
  // When the level opened: a time limit counts from then.
  let openedAt = 0;

  // ---- Start ----

  function loadImages(names) {
    return Promise.all(names.map(name => new Promise(resolve => {
      const image = new Image();
      image.onload = image.onerror = resolve;
      image.src = name + '.png';
      images[name] = image;
    })));
  }

  function start() {
    window.addEventListener('resize', layout);
    listenToPointer();
    $('play').addEventListener('click', openStore);
    $('endcard').addEventListener('click', openStore);
    openLevel(0);
    // The text may get taller once its font is there.
    if (document.fonts) document.fonts.ready.then(layout);
    requestAnimationFrame(frame);
  }

  function openStore() {
    if (window.ExitApi) ExitApi.exit();
  }

  function darker(hex, brightness) {
    const n = parseInt(hex.slice(1), 16);
    return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v * brightness)).join(',')})`;
  }

  // Each picture is colored once for each color.
  function inColor(name, color) {
    const key = name + color;
    if (!tinted[key]) tinted[key] = tint(images[name], color);
    return tinted[key];
  }

  // A gray picture in a color, as Unity's sprite color does it.
  function tint(image, color) {
    const copy = document.createElement('canvas');
    copy.width = image.width;
    copy.height = image.height;
    const c = copy.getContext('2d');
    c.drawImage(image, 0, 0);
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = color;
    c.fillRect(0, 0, copy.width, copy.height);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(image, 0, 0);
    return copy;
  }

  // Counted in game time, which stands still while the ad is not shown.
  function later(seconds, call) {
    laterCalls.push({ at: time + seconds, call });
  }

  function runLaterCalls() {
    const due = laterCalls.filter(entry => entry.at <= time);
    laterCalls = laterCalls.filter(entry => entry.at > time);
    due.forEach(entry => entry.call());
  }

  // ---- Levels ----

  function openLevel(index) {
    levelIndex = index;
    level = LEVELS[index];
    skin = SKINS[level.skin];
    Sound.music(level.skin);
    board = new Board(level);
    stroke = new Stroke(board, S, reject);
    if (level.links) stroke.linkedTo = linkMap(level.links);
    cellPopAt = [];
    nodePopAt = [];
    shakeAt = [];
    shownOwner = new Array(board.gridCount).fill(-1);
    shownConnected = level.flows.map(() => false);
    shownActive = -1;
    sweep();
    locked = false;
    pointer = null;
    openedAt = lastInputAt = time;
    hint = null;
    linked = new Set();
    dressPage();
    say(messageFor());
    $('rule').textContent = level.rule || '';
    layout();
  }

  function dressPage() {
    ['--top', '--middle', '--bottom'].forEach((name, i) => document.body.style.setProperty(name, skin.backdrop[i]));
    document.body.classList.toggle('final', Boolean(level.final || level.timeLimit));
    document.body.classList.toggle('timed', Boolean(level.timeLimit));
    $('badge').textContent = level.badge || '';
  }

  // Every place on the grid that has a cell.
  function places() {
    return Array.from({ length: board.gridCount }, (_, place) => place).filter(place => !board.holes.has(place));
  }

  // Every cell pops, from the top-left to the bottom-right.
  function sweep() {
    places().forEach(place => {
      cellPopAt[place] = time + (place % level.w + Math.floor(place / level.w)) * S.celebrateStagger;
    });
  }

  function winLevel() {
    if (locked) return;
    locked = true;
    pointer = null;
    Sound.win();
    praise(level.praise);
    sweep();
    level.flows.forEach((_, color) => { nodePopAt[color] = time; });
    places().forEach(place => burst(place, ownerShownAt(place), 3));
    later(S.celebration, () => (levelIndex === LEVELS.length - 1 ? showEndCard() : openLevel(levelIndex + 1)));
  }

  // A player who stops or takes long is taken to the final level, and on it to the end card.
  function endIfOver() {
    if (locked) return;
    if (level.timeLimit) return countDown();
    const idle = time - lastInputAt > S.endIfIdle;
    const long = touched && time - firstTouchAt > S.endAfterPlay;
    if (!idle && !(long && pointer === null)) return;
    if (level.final || levelIndex === LEVELS.length - 1) showEndCard();
    else openLevel(LEVELS.length - 1);
  }

  // A timed level ends only when it is solved or its time runs out.
  function countDown() {
    const left = Math.max(0, level.timeLimit - (time - openedAt));
    showTimeLeft(left);
    if (left === 0) loseByTime();
  }

  function showTimeLeft(left) {
    const seconds = Math.ceil(left), timer = $('timer');
    timer.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    timer.classList.toggle('hurry', seconds <= S.hurrySeconds);
  }

  function loseByTime() {
    if (pointer !== null) stroke.release();
    locked = true;
    pointer = null;
    hint = null;
    Sound.reject();
    praise("Time's up!");
    $('headline').textContent = "Time's up!";
    $('subline').textContent = 'Finish it in the full game!';
    document.body.classList.add('lost');
    later(S.celebration, showEndCard);
  }

  // The title as the player goes: the tutorial's steps on the first level.
  function messageFor() {
    const joined = level.flows.filter((_, color) => board.isConnected(color)).length;
    const steps = level.tutorial;
    if (!steps) return board.allConnected ? 'Fill every square!' : level.title;
    if (joined === level.flows.length) return steps.fill;
    if (joined === level.flows.length - 1) return steps.last;
    return joined === 0 ? steps.first : steps.next;
  }

  // Each pair joined is cheered, but for the one that solves the level: winLevel cheers that.
  function cheerLink(color) {
    if (level.final) return countFinalLink(color);
    if (board.solved) return;
    const joined = level.flows.filter((_, each) => board.isConnected(each)).length;
    praise(S.cheers[(joined - 1) % S.cheers.length]);
  }

  // A pair counts once, also when it is cut and joined again.
  function countFinalLink(color) {
    linked.add(color);
    if (linked.size < level.final.links) {
      praise(S.cheers[linked.size - 1]);
      return;
    }
    if (pointer !== null) stroke.release();
    locked = true;
    pointer = null;
    Sound.win();
    praise(level.praise);
    sweep();
    level.flows.forEach((_, each) => { nodePopAt[each] = time; });
    later(S.celebration, showEndCard);
  }

  // The ad is over: the whole card opens the store.
  function showEndCard() {
    if (ended) return;
    ended = locked = true;
    pointer = null;
    hint = null;
    floating = Array.from({ length: S.floatingBlocks }, (_, i) => ({
      x: Math.random(), y: Math.random(), size: 0.04 + Math.random() * 0.07, speed: 0.03 + Math.random() * 0.06,
      turn: Math.random() * 6, spin: Math.random() - 0.5, color: i % skin.colors.length,
    }));
    document.body.classList.add('ended');
    Sound.win();
  }

  function say(text) {
    const title = $('title');
    if (title.textContent === text) return;
    title.textContent = text;
    replay(title, 'pop');
  }

  function praise(text) {
    const box = $('praise'), word = document.createElement('span');
    word.textContent = text;
    box.replaceChildren(word);
    box.style.fontSize = '';
    fitWidth(box, word);
    replay(box, 'show');
  }

  // A long line such as "Oops! Start again" is wider than a small board at the full size.
  function fitWidth(box, word) {
    const room = box.clientWidth * S.praiseRoom;
    if (word.offsetWidth > room) box.style.fontSize = parseFloat(getComputedStyle(box).fontSize) * room / word.offsetWidth + 'px';
  }

  function replay(element, className) {
    element.classList.remove(className);
    void element.offsetWidth; // Makes the browser start the animation again.
    element.classList.add(className);
  }

  // ---- Touch ----

  function listenToPointer() {
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('contextmenu', event => event.preventDefault());
  }

  function onDown(event) {
    Sound.unlock();
    noteInput();
    if (locked || pointer !== null) return;
    if (level.links && !canResumeAt(stroke.startCellAt(toCells(event)))) return refuseStart(toCells(event));
    if (!stroke.press(toCells(event))) return;
    pointer = event.pointerId;
    refresh();
  }

  function onMove(event) {
    if (pointer === null || event.pointerId !== pointer) return;
    noteInput();
    stroke.dragTo(toCells(event));
    refresh();
  }

  // As in the game, a level is solved when the finger lets go.
  function onUp(event) {
    if (pointer === null || event.pointerId !== pointer) return;
    noteInput();
    stroke.release();
    pointer = null;
    refresh();
    if (board.solved) winLevel();
    else say(messageFor());
  }

  // ---- Links: along the chain, in order ----

  function linkMap(links) {
    const map = new Map();
    for (let i = 0; i < links.length; i += 2) {
      map.set(links[i], links[i + 1]);
      map.set(links[i + 1], links[i]);
    }
    return map;
  }

  function chainStart() {
    return level.flows[0][0];
  }

  // The finger may rest: the chain goes on from where it stopped, in order. The last color drawn so far, -1 for none.
  function lastDrawn() {
    return board.paths.map(path => path.length > 0).lastIndexOf(true);
  }

  // Where the chain goes on: its start, the tip of the last color, or the next color's block once that one is joined.
  function chainTip() {
    const color = lastDrawn();
    if (color < 0) return chainStart();
    if (board.isConnected(color) && level.flows[color + 1]) return level.flows[color + 1][0];
    const path = board.paths[color];
    return path[path.length - 1];
  }

  // The tip, or back along the last color's path (not its far block, which would restart it from the wrong end).
  function canResumeAt(cell) {
    const color = lastDrawn(), path = color >= 0 ? board.paths[color] : [];
    const far = color >= 0 && board.isConnected(color) ? path[path.length - 1] : -1;
    return cell === chainTip() || (path.includes(cell) && cell !== far);
  }

  // Anywhere but where the chain goes on: that place shakes, and the rule pops.
  function refuseStart(point) {
    const cell = stroke.startCellAt(point);
    if (cell >= 0 && board.endpoint[cell] >= 0) reject(cell);
    shakeAt[chainTip()] = time;
    replay($('rule'), 'pop');
  }

  function toCells(event) {
    return { x: (event.clientX - view.x) / view.cell, y: (event.clientY - view.y) / view.cell };
  }

  function noteInput() {
    if (!touched) {
      touched = true;
      firstTouchAt = time;
    }
    lastInputAt = time;
    hint = null;
  }

  function reject(cell) {
    if (board.endpoint[cell] < 0) return;
    shakeAt[board.placeOf(cell)] = time;
    Sound.reject();
  }

  // ---- What a change of the board sets off, as the game's BoardView does ----

  function refresh() {
    refreshFills();
    if (board.active !== shownActive) {
      shownActive = board.active;
      if (shownActive >= 0) nodePopAt[shownActive] = time;
    }
    level.flows.forEach((_, color) => {
      const connected = board.isConnected(color), before = shownConnected[color];
      shownConnected[color] = connected;
      if (connected && !before) {
        playLinkWave(color);
        cheerLink(color);
      }
    });
  }

  function refreshFills() {
    let filledAny = false;
    places().forEach(place => {
      const owner = ownerShownAt(place);
      if (owner === shownOwner[place]) return;
      shownOwner[place] = owner;
      if (owner < 0) return;
      cellPopAt[place] = time;
      filledAny = true;
    });
    // Cut paths growing back also fill cells; only the stroke being drawn sounds.
    if (filledAny && board.active >= 0) Sound.step(board.paths[board.active].length);
  }

  // A bridge's slot shows the color crossing over it, or the one under it while none crosses over.
  function ownerShownAt(place) {
    const [over, under] = board.cellsAt(place);
    return board.owner[over] < 0 && under !== undefined ? board.owner[under] : board.owner[over];
  }

  function playLinkWave(color) {
    const path = board.paths[color];
    nodePopAt[color] = time;
    path.forEach((cell, i) => { cellPopAt[board.placeOf(cell)] = time + i * S.linkWaveStagger; });
    burst(board.placeOf(path[0]), color, S.linkBurstCount);
    burst(board.placeOf(path[path.length - 1]), color, S.linkBurstCount);
    Sound.connect();
  }

  // ---- Hint: the hand draws the next color of the solution ----

  function updateHint() {
    const waited = time - lastInputAt;
    const wait = touched ? S.hintAfterIdle : S.firstHint;
    if (locked || pointer !== null || waited < wait) {
      hint = null;
      return;
    }
    if (hint) return;
    // On a Links level the hand draws the start of the chain in one go: the player finds the rest.
    if (level.links) {
      const flows = level.flows.slice(0, level.hints);
      hint = { cells: flows.flat(), color: 0, parts: chainParts(flows), startedAt: time };
      return;
    }
    const color = level.hintOrder.slice(0, level.hints).find(c => !board.matchesSolution(c));
    if (color !== undefined) hint = { cells: level.flows[color], color, startedAt: time };
  }

  // One piece per color, each running on to the next color's block so the link between them is drawn too.
  function chainParts(flows) {
    return flows.map((cells, color) => ({ cells: flows[color + 1] ? cells.concat(flows[color + 1][0]) : cells, color }));
  }

  // The hand's line, each color in its own color.
  function drawGuide(guide) {
    if (!hint.parts) return strokeLine(guide, skin.colors[hint.color]);
    let left = Line.lengthOf(guide);
    for (const part of hint.parts) {
      if (left <= 0) break;
      const line = Line.through(board, part.cells, S.cornerRoundness);
      strokeLine(Line.cutAfter(line, left), skin.colors[part.color]);
      left -= Line.lengthOf(line);
    }
  }

  // The line the hand has drawn so far: it waits at the start, moves to the end, waits there and starts over.
  function hintLine() {
    const line = Line.through(board, hint.cells, S.cornerRoundness), length = Line.lengthOf(line);
    const move = length / S.handSpeed, pause = 0.5;
    const t = (time - hint.startedAt) % (move + pause * 2);
    return Line.cutAfter(line, Math.max(0, Math.min(length, (t - pause) * S.handSpeed)));
  }

  // ---- What surrounds the board once the ad is over ----

  // ---- Drawing ----

  function layout() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const room = $('board').getBoundingClientRect();
    const cell = Math.min(room.width / (level.w + S.frameBorder * 2), room.height / (level.h + S.frameBorder * 2));
    view = {
      cell,
      x: room.left + (room.width - cell * level.w) / 2,
      y: room.top + (room.height - cell * level.h) / 2,
    };
    // The praise is over the board, which is not in the middle of the screen when the phone lies sideways.
    for (const side of ['left', 'top', 'width', 'height']) $('praise').style[side] = room[side] + 'px';
  }

  function frame(now) {
    const delta = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    time += delta;
    runLaterCalls();
    updateHint();
    endIfOver();
    moveFloating(delta);
    moveParticles(delta);
    draw();
    requestAnimationFrame(frame);
  }

  function draw() {
    const lines = board.paths.map((path, color) => lineOf(path, color));
    const guide = hint ? hintLine() : null;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.save();
    if (ended) {
      drawRays();
      drawFloating();
    }
    drawFrame();
    places().forEach(drawCell);
    board.walls.forEach(drawWall);
    if (pointer !== null && board.active >= 0) drawFingerMark();
    board.paths.forEach(drawNecks);
    if (guide) faded(() => drawGuide(guide));
    lines.forEach((line, color) => strokeLine(line.points, skin.colors[color]));
    board.bridges.forEach(place => drawBridge(place, lines, guide));
    if (level.links && skin.clasp) drawClasps();
    board.endpoint.forEach((color, cell) => { if (color >= 0) drawNode(cell, color); });
    ctx.restore();
    drawParticles();
    if (guide) drawHand(guide[guide.length - 1]);
  }

  // The line of a color, and the cell its end reaches into while it is being drawn (-1 for none).
  function lineOf(path, color) {
    if (pointer !== null && color === board.active) return Line.reaching(board, stroke.finger, S.cornerRoundness);
    return { points: Line.through(board, path, S.cornerRoundness), target: -1 };
  }

  function faded(drawIt) {
    ctx.globalAlpha = 0.45;
    drawIt();
    ctx.globalAlpha = 1;
  }

  function center(place) {
    return {
      x: view.x + (place % level.w + 0.5) * view.cell,
      y: view.y + (Math.floor(place / level.w) + 0.5) * view.cell,
    };
  }

  function roundedRect(x, y, w, h, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function boardCenter() {
    return { x: view.x + view.cell * level.w / 2, y: view.y + view.cell * level.h / 2 };
  }

  function moveFloating(delta) {
    for (const block of floating) {
      block.y = block.y < -0.15 ? 1.15 : block.y - block.speed * delta;
      block.turn += block.spin * delta;
    }
  }

  // Beams of light turning behind the end card.
  function drawRays() {
    const { x, y } = boardCenter(), far = Math.hypot(window.innerWidth, window.innerHeight);
    const step = Math.PI * 2 / S.rays;
    ctx.fillStyle = `rgba(255,255,255,${S.raysOpacity})`;
    for (let i = 0; i < S.rays; i++) {
      const angle = time * S.raysSpeed + i * step;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
      ctx.lineTo(x + Math.cos(angle + step / 2) * far, y + Math.sin(angle + step / 2) * far);
      ctx.fill();
    }
  }

  // Placed as shares of the screen, so they stay on it when the phone is turned.
  function drawFloating() {
    const unit = Math.min(window.innerWidth, window.innerHeight);
    for (const block of floating) {
      ctx.save();
      ctx.globalAlpha = S.floatingOpacity;
      ctx.translate(block.x * window.innerWidth, block.y * window.innerHeight);
      ctx.rotate(block.turn);
      drawImageAt(nodeBody(block.color), 0, 0, block.size * unit);
      ctx.restore();
    }
  }

  function drawFrame() {
    const border = view.cell * S.frameBorder;
    roundedRect(view.x - border, view.y - border, view.cell * level.w + border * 2, view.cell * level.h + border * 2, view.cell * 0.16);
    ctx.fillStyle = skin.frame;
    ctx.fill();
  }

  // The game's bouncy pop: 0.55, 1.14, 0.96, 1. One still to come changes nothing yet.
  function popScale(startedAt, seconds = S.popSeconds) {
    const t = startedAt === undefined ? 1 : (time - startedAt) / seconds;
    if (t < 0 || t >= 1) return 1;
    if (t < 0.45) return 0.55 + (1.14 - 0.55) * (t / 0.45);
    if (t < 0.75) return 1.14 + (0.96 - 1.14) * ((t - 0.45) / 0.3);
    return 0.96 + 0.04 * ((t - 0.75) / 0.25);
  }

  function drawImageAt(image, x, y, size) {
    ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
  }

  function drawCell(place) {
    const { x, y } = center(place);
    const pop = popScale(cellPopAt[place]), size = view.cell * 0.95 * pop;
    roundedRect(x - size / 2, y - size / 2, size, size, size * 0.12);
    ctx.fillStyle = skin.slot;
    ctx.fill();
    const color = ownerShownAt(place);
    if (color < 0) return;
    const fill = inColor(skin.fill, darker(skin.colors[color], S.fillBrightness));
    drawImageAt(fill, x, y, view.cell * S.cellGrowth * pop);
  }

  // Stands on the edge between its two cells.
  function drawWall([a, b]) {
    const from = center(a), to = center(b), upright = from.y === to.y;
    const thick = view.cell * S.wallThickness * S.wallShown, long = view.cell * S.wallShown;
    const w = upright ? thick : long, h = upright ? long : thick;
    roundedRect((from.x + to.x - w) / 2, (from.y + to.y - h) / 2, w, h, thick * 0.3);
    ctx.fillStyle = S.wall;
    ctx.fill();
  }

  function drawNode(cell, color) {
    const place = board.placeOf(cell);
    let { x, y } = center(place);
    const shaken = shakeAt[place] === undefined ? S.shakeSeconds : time - shakeAt[place];
    if (shaken < S.shakeSeconds)
      x += Math.sin(shaken * S.shakeFrequency) * S.shakeDistance * (1 - shaken / S.shakeSeconds) * view.cell;
    const pulsing = level.links ? cell === chainTip() && pointer === null : hint && hint.color === color;
    const beat = pulsing ? 1 + 0.06 * Math.sin(time * 8) : 1;
    const scale = view.cell * popScale(nodePopAt[color]) * beat;
    if (skin.base && pathLeaves(cell, color)) {
      drawImageAt(inColor(skin.base, skin.colors[color]), x, y, scale * S.baseSize);
      drawImageAt(images[skin.baseShine], x, y, scale * S.baseSize);
    }
    drawImageAt(nodeBody(color), x, y, scale * S.nodeSize);
    if (skin.nodes) return;
    drawImageAt(images[skin.pictures ? skin.pictures[color] : skin.shine], x, y, scale * S.nodeSize);
    if (!skin.symbols) return;
    ctx.globalAlpha = S.symbolOpacity;
    drawImageAt(inColor('symbol' + color % skin.symbols, '#000000'), x, y, scale * S.symbolSize);
    ctx.globalAlpha = 1;
  }

  function nodeBody(color) {
    return skin.nodes ? images[skin.nodes[color]] : inColor(skin.node, skin.colors[color]);
  }

  // Whether a path starts or ends at a node.
  function pathLeaves(cell, color) {
    const path = board.paths[color];
    return path.length > 1 && (path[0] === cell || path[path.length - 1] === cell);
  }

  // Under the paths: where each end of a path flows into its node.
  function drawNecks(path, color) {
    if (!skin.neck || path.length < 2) return;
    const ends = [[path[0], path[1]], [path[path.length - 1], path[path.length - 2]]];
    for (const [cell, next] of ends) {
      if (board.endpoint[cell] !== color) continue;
      const at = center(board.placeOf(cell)), towards = center(board.placeOf(next));
      ctx.save();
      ctx.translate(at.x, at.y);
      ctx.rotate(Math.atan2(towards.y - at.y, towards.x - at.x));
      drawImageAt(inColor(skin.neck, skin.colors[color]), 0, 0, view.cell * S.neckSize * popScale(nodePopAt[color]));
      ctx.restore();
    }
  }

  // Points are in cells, see line.js.
  function strokeLine(points, color) {
    if (points.length < 2) return;
    const opacity = ctx.globalAlpha;
    ctx.lineCap = ctx.lineJoin = 'round';
    trace(points);
    for (const band of skin.line) {
      ctx.globalAlpha = opacity * (band.opacity || 1);
      ctx.strokeStyle = darker(color, band.shade);
      ctx.lineWidth = view.cell * S.pathWidth * band.width;
      ctx.stroke();
    }
    ctx.globalAlpha = opacity;
    skin.glosses.forEach(gloss => strokeGloss(points, gloss));
    if (skin.stars) drawStars(points);
  }

  function strokeGloss(points, gloss) {
    const width = view.cell * S.pathWidth, beside = Line.beside(points, gloss.offset * S.pathWidth);
    ctx.save();
    if (gloss.dash) {
      ctx.setLineDash(gloss.dash.map(length => length * width));
      ctx.lineDashOffset = gloss.dashStart * width;
      ctx.lineCap = 'butt';
      beside.reverse(); // Dashes start at the loose end.
    }
    trace(beside);
    ctx.strokeStyle = `rgba(255,255,255,${gloss.opacity})`;
    ctx.lineWidth = width * gloss.width;
    ctx.stroke();
    ctx.restore();
  }

  function drawStars(points) {
    const marks = skin.stars.map(([along, across, radius, opacity]) =>
      ({ along: along * S.pathWidth, across: across * S.pathWidth, radius, opacity }));
    for (const { x, y, mark } of Line.scatter(points, marks, skin.starsEvery * S.pathWidth)) {
      ctx.fillStyle = `rgba(255,255,255,${mark.opacity})`;
      ctx.beginPath();
      ctx.arc(view.x + x * view.cell, view.y + y * view.cell, mark.radius * S.pathWidth * view.cell, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function trace(points) {
    ctx.beginPath();
    points.forEach(p => ctx.lineTo(view.x + p.x * view.cell, view.y + p.y * view.cell));
  }

  // The deck hides the paths under it; the part of a line that lies on it is drawn again on top, round ends and all,
  // and grows with a stroke (or the hand) still on its way over.
  function drawBridge(place, lines, guide) {
    drawDeck(place);
    // Only on the deck: the line's round ends, one for each of its bands, would lie over the line next to it.
    ctx.save();
    deckShape(place);
    ctx.clip();
    if (guide && hint.cells.includes(place)) faded(() => strokeLine(Line.onCell(board, guide, place), skin.colors[hint.color]));
    const over = lines.findIndex((line, color) => board.owner[place] === color || line.target === place);
    if (over >= 0) strokeLine(Line.onCell(board, lines[over].points, place), skin.colors[over]);
    ctx.restore();
  }

  // The deck's outline, rails included, as the current path.
  function deckShape(place) {
    const { x, y } = center(place), cell = view.cell, upright = board.upright.includes(place);
    const along = cell * 0.9, across = cell * (S.deckHeight + S.railThickness);
    const w = upright ? across : along, h = upright ? along : across;
    ctx.beginPath();
    ctx.rect(x - w / 2, y - h / 2, w, h);
  }

  function drawDeck(place) {
    const { x, y } = center(place), cell = view.cell;
    const height = cell * S.deckHeight, rail = cell * S.railThickness, width = cell * 0.9;
    ctx.save();
    ctx.translate(x, y);
    if (board.upright.includes(place)) ctx.rotate(Math.PI / 2);
    roundedRect(-width / 2, -height / 2, width, height, cell * 0.04);
    ctx.fillStyle = skin.deck;
    ctx.fill();
    ctx.fillStyle = S.rail;
    for (const side of [-1, 1]) {
      roundedRect(-width / 2, side * height / 2 - rail / 2, width, rail, rail / 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Between each pair of linked blocks, under the blocks, as the game's LinkView with linkUnderNodes.
  function drawClasps() {
    const links = level.links, { piece, first, shine, socket } = skin.clasp;
    for (let i = 0; i < links.length; i += 2) {
      const a = center(links[i]), b = center(links[i + 1]);
      const colorA = board.endpoint[links[i]], colorB = board.endpoint[links[i + 1]];
      const joined = board.isConnected(colorA) && board.isConnected(colorB);
      ctx.save();
      ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
      ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
      const size = view.cell * S.claspSize;
      drawImageAt(inColor(piece, joined ? skin.colors[colorB] : socket), 0, 0, size);
      drawImageAt(inColor(first, joined ? skin.colors[colorA] : socket), 0, 0, size);
      drawImageAt(images[shine], 0, 0, size);
      ctx.restore();
    }
  }

  // A disc of the stroke's color lies under the finger.
  function drawFingerMark() {
    ctx.globalAlpha = S.fingerMarkOpacity;
    ctx.fillStyle = skin.colors[board.active];
    ctx.beginPath();
    ctx.arc(view.x + stroke.finger.x * view.cell, view.y + stroke.finger.y * view.cell,
      Math.min(window.innerWidth, window.innerHeight) * S.fingerMarkScreen / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // The fingertip, at 41% across and 5% down the picture, is on the line's end.
  function drawHand(tip) {
    const height = view.cell * 1.5, width = height * images.hand.width / images.hand.height;
    ctx.drawImage(images.hand, view.x + tip.x * view.cell - width * 0.41, view.y + tip.y * view.cell - height * 0.05, width, height);
  }

  // ---- Particles ----

  function burst(place, color, count) {
    const from = center(place);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2, speed = view.cell * (1.5 + Math.random() * 4);
      particles.push({
        x: from.x, y: from.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - view.cell * 2,
        turn: Math.random() * 6, size: view.cell * (0.1 + Math.random() * 0.12), life: 0.9,
        image: inColor(skin.particle, skin.colors[color]),
      });
    }
  }

  function moveParticles(delta) {
    for (const p of particles) {
      p.vy += view.cell * 12 * delta;
      p.x += p.vx * delta;
      p.y += p.vy * delta;
      p.turn += delta * 5;
      p.life -= delta;
    }
    particles = particles.filter(p => p.life > 0);
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.turn);
      drawImageAt(p.image, 0, 0, p.size * 1.6);
      ctx.restore();
    }
  }

  // Every picture the levels' skins use.
  function imageNames() {
    const used = LEVELS.map(each => SKINS[each.skin]);
    const names = used.flatMap(each => [each.fill, each.node, each.shine, each.particle, each.base, each.baseShine, each.neck,
      ...(each.clasp ? [each.clasp.piece, each.clasp.first, each.clasp.shine] : [])]
      .concat(each.pictures || [], each.nodes || [], Array.from({ length: each.symbols }, (_, i) => 'symbol' + i)));
    return [...new Set(['hand', ...names])].filter(Boolean);
  }

  loadImages(imageNames()).then(start);
})();
