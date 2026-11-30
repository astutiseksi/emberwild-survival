// Emberwild — synthesised sound. Every effect is built from oscillators
// and filtered noise in WebAudio, so the game ships no audio files and
// plays fully offline. Audio starts on the player's first gesture.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.fireNodes = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _noise(dur, vol, filterFreq, type = 'lowpass') {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
    src.stop(t + dur);
  }

  chop() {
    this._noise(0.09, 0.5, 900);
    this._tone(140, 0.08, 'triangle', 0.35, 70);
  }

  pickup() {
    this._tone(620, 0.09, 'sine', 0.3, 940);
  }

  craft() {
    this._tone(330, 0.1, 'triangle', 0.3);
    setTimeout(() => this._tone(495, 0.14, 'triangle', 0.3), 90);
    setTimeout(() => this._tone(660, 0.18, 'triangle', 0.25), 190);
  }

  denied() {
    this._tone(180, 0.16, 'square', 0.15, 120);
  }

  eat() {
    this._tone(420, 0.07, 'sine', 0.3, 300);
    setTimeout(() => this._tone(520, 0.08, 'sine', 0.25, 380), 80);
  }

  hit() {
    this._noise(0.12, 0.55, 500);
    this._tone(110, 0.12, 'sawtooth', 0.3, 60);
  }

  hurt() {
    this._tone(220, 0.22, 'sawtooth', 0.35, 90);
  }

  growl() {
    this._tone(85, 0.7, 'sawtooth', 0.28, 55);
    this._noise(0.6, 0.14, 300);
  }

  wolfDown() {
    this._tone(300, 0.3, 'sawtooth', 0.3, 60);
    this._noise(0.25, 0.3, 400);
  }

  // A soft crackling fire loop that follows the nearest campfire.
  startFireLoop() {
    if (!this.ctx || this.fireNodes) return;
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.6;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.0;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 7;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    lfo.start();
    this.fireNodes = { gain };
  }

  setFireLevel(level) {
    if (this.fireNodes) {
      this.fireNodes.gain.gain.setTargetAtTime(level * 0.09, this.ctx.currentTime, 0.4);
    }
  }

  // Wind that rises and falls with the rain.
  wind(intensity) {
    if (!this.ctx || this.muted) return;
    this._noise(1.4, 0.05 + intensity * 0.1, 300 + intensity * 400, 'bandpass');
  }
}
