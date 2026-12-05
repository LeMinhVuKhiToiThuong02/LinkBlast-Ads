// Sounds made with Web Audio: Google's ZIP takes no audio files. Nothing plays before the player's first touch.
const Sound = {
  context: null,

  // Called from a touch, the only time a browser lets sound start.
  unlock() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!this.context) this.context = new AudioContextClass();
    if (this.context.state === 'suspended') this.context.resume();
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
