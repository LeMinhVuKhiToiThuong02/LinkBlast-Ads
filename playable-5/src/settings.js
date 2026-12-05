// Every value to tune. Lengths are in cells, times in seconds.
const SETTINGS = {
  // The ad's flow. The final level also comes when the player stops or takes long, and on it the end card; the store
  // never opens by itself.
  firstHint: 0.6,
  hintAfterIdle: 3,
  celebration: 1.5,
  endIfIdle: 20,
  endAfterPlay: 120,
  handSpeed: 3.2,
  // A clasp's picture, as a share of a cell: its piece runs from one block's middle to the other's.
  claspSize: 1.1,
  // A timed level's clock turns red and pulses for its last seconds.
  hurrySeconds: 10,
  // Said as each pair is joined.
  cheers: ['Nice!', 'Great!', 'Awesome!', 'Super!'],

  // Behind the end card.
  rays: 14,
  raysOpacity: 0.09,
  raysSpeed: 0.18,
  floatingBlocks: 18,
  floatingOpacity: 0.35,

  // See-through colors. The game blends them in linear color space and a browser does not, so these are the values
  // that look the same: the game's are 0.35, 0.3 and 0.85. (So are the opacities in skins.js.)
  fingerMarkOpacity: 0.57,
  symbolOpacity: 0.15,
  rail: 'rgba(255,255,255,.92)',

  // From here on the game's own values: Game.unity (BoardView, BoardInput), and its prefabs. What
  // a skin changes is in skins.js.
  startReach: 0.8,
  switchMargin: 0.12,
  detourToSparePaths: 2,
  pathWidth: 0.4,
  cornerRoundness: 0.7,
  // The disc under the finger is finger-sized on every board, as in Flow Free: a share of the screen's shorter side.
  fingerMarkScreen: 0.25,
  frameBorder: 0.06,
  cellGrowth: 1.05,
  nodeSize: 0.8,
  symbolSize: 0.4,
  baseSize: 0.92,
  neckSize: 1.84,
  fillBrightness: 0.62,
  deckHeight: 0.62,
  railThickness: 0.07,
  // The wall's picture has a clear margin: it shows on this much of its size.
  wallThickness: 0.12,
  wallShown: 0.92,
  wall: '#edf2fa',
  linkWaveStagger: 0.025,
  celebrateStagger: 0.035,
  linkBurstCount: 10,
  shakeDistance: 0.09,
  shakeSeconds: 0.28,
  shakeFrequency: 42,
  popSeconds: 0.3,
  // Share of the board's width the praise line may fill.
  praiseRoom: 0.92,
};

if (typeof module !== 'undefined') module.exports = SETTINGS;
