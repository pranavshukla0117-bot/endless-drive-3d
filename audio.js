// All sounds are synthesised with WebAudio: no asset files, no licences.
import { clamp } from 'three/src/math/MathUtils.js';

export class Audio {
  constructor(settings) { this.s = settings; this.ctx = null; }
  /** Must be called from a user gesture. */
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC());
    this.master = c.createGain(); this.master.connect(c.destination);
    const len = c.sampleRate * 2;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    const loop = (type, freq) => {
      const src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq;
      const g = c.createGain(); g.gain.value = 0;
      src.connect(f).connect(g).connect(this.master); src.start();
      return { f, g };
    };
    this.rain = loop('highpass', 1800);
    this.wind = loop('bandpass', 420);
    this.road = loop('lowpass', 260); // tyre / movement noise

    this.engineGain = c.createGain(); this.engineGain.gain.value = 0;
    this.engineFilter = c.createBiquadFilter(); this.engineFilter.type = 'lowpass';
    this.oscs = [['sawtooth', 1], ['square', 0.5], ['triangle', 2.01]].map(([type, mult]) => {
      const o = c.createOscillator(); o.type = type; o.frequency.value = 40 * mult;
      o.connect(this.engineFilter); o.start();
      return { o, mult };
    });
    this.engineFilter.connect(this.engineGain).connect(this.master);
    this.applyVolume();
  }
  applyVolume() { if (this.ctx) this.master.gain.setTargetAtTime(this.s.muted ? 0 : this.s.volume, this.ctx.currentTime, 0.02); }
  update(speed, vehicle, weather, driving, airless) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, set = (p, v) => p.setTargetAtTime(v, t, 0.1);
    const v = clamp(speed / 27.8, 0, 1);
    const base = { bike: 70, sedan: 46, suv: 38, truck: 28 }[vehicle];
    // fake automatic gearbox: pitch climbs and drops four times
    const gear = (v * 3.999) % 1;
    const f = base * (1 + v * 0.7 + gear * 0.55);
    this.oscs.forEach((e) => set(e.o.frequency, f * e.mult));
    set(this.engineFilter.frequency, 220 + v * 700);
    set(this.engineGain.gain, driving ? 0.1 + v * 0.05 : 0);
    set(this.road.g.gain, driving ? v * 0.35 : 0);
    set(this.rain.g.gain, driving ? weather.rain * 0.22 : 0);
    set(this.wind.g.gain, driving ? (weather.wind * 0.35 + v * 0.12) * (airless ? 0.25 : 1) : 0);
    set(this.wind.f.frequency, 380 + Math.sin(t * 0.7) * 150 * weather.wind);
  }
  burst(delay, dur, freq, vol) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay;
    const src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(60, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this.master); src.start(t); src.stop(t + dur);
  }
  thunder(delay) { this.burst(delay, 2.8, 500, 0.9); this.burst(delay + 0.25, 2, 250, 0.7); }
  crash() { this.burst(0, 0.5, 3000, 0.9); this.burst(0.04, 0.9, 400, 0.8); }
  suspend() { this.ctx?.suspend(); }
  resume() { this.ctx?.resume(); }
}
