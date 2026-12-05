// Sounds made with Web Audio, and the skin's music from music.js: Google's ZIP takes no audio files. Nothing plays
// before the player's first touch.
// Matches build.py's LOUD_ENOUGH.
const S_LOUD = 0.02;

const Sound = {
  context: null,
  wanted: null, playing: null, track: null, buffers: {},

  // Called from a touch, the only time a browser lets sound start.
  unlock() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!this.context) {
      this.context = new AudioContextClass();
      // An ad in the background stays quiet.
      document.addEventListener('visibilitychange', () => document.hidden ? this.context.suspend() : this.context.resume());
    }
    if (this.context.state === 'suspended' && !document.hidden) this.context.resume();
    this.music(this.wanted);
  },

  // The skin's music, looped at the game's volume (its music AudioSource: 0.4). It waits for the first touch.
  music(skin) {
    this.wanted = skin;
    if (!this.context || this.playing === skin || !MUSIC[skin]) return;
    this.playing = skin;
    if (this.track) this.track.stop();
    this.track = null;
    this.decode(skin).then(buffer => {
      if (this.playing === skin) this.loop(buffer, MUSIC[skin]);
    }).catch(() => {});
  },

  decode(skin) {
    if (!this.buffers[skin]) {
      const bytes = Uint8Array.from(atob(MUSIC[skin].mp3), c => c.charCodeAt(0));
      this.buffers[skin] = new Promise((done, fail) => this.context.decodeAudioData(bytes.buffer, done, fail));
    }
    return this.buffers[skin];
  },

  // An MP3 starts with a short silence the WAV had not: found by where the sound begins, the loop skips it.
  loop(buffer, music) {
    const data = buffer.getChannelData(0);
    let first = 0;
    while (first < data.length && Math.abs(data[first]) <= S_LOUD) first++;
    const delay = Math.max(0, first / buffer.sampleRate - music.lead);
    const track = this.context.createBufferSource(), gain = this.context.createGain();
    track.buffer = buffer;
    track.loop = true;
    track.loopStart = delay;
    track.loopEnd = Math.min(buffer.duration, delay + music.seconds);
    gain.gain.value = 0.4;
    track.connect(gain);
    gain.connect(this.context.destination);
    track.start(0, delay);
    this.track = track;
  },

  note(frequency, delay = 0, seconds = 0.14, volume = 0.16, type = 'triangle') {
    if (!this.context || document.hidden) return;
    const start = this.context.currentTime + delay;
    const tone = this.context.createOscillator(), gain = this.context.createGain();
    tone.type = type;
    tone.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    tone.connect(gain);
    gain.connect(this.context.destination);
    tone.start(start);
    tone.stop(start + seconds);
  },

  // Rises as the path grows.
  step(length) { this.note(330 * Math.pow(2, Math.min(length, 14) / 12), 0, 0.1, 0.12); },
  connect() { [523, 659, 784].forEach((f, i) => this.note(f, i * 0.06, 0.22)); },
  reject() { this.note(150, 0, 0.12, 0.1, 'square'); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.note(f, i * 0.1, 0.35)); },
};
