/**
 * The sound of the flight. The browser makes all of it while it plays, there are no audio files: a soft chord for every room, glass tones when words arrive, and air that grows with the speed of
 * the camera. It is silent until the visitor asks for it. It only knows about tones; what happens on the page is listened to in sound/ear.ts.
 */
const F = (n: number) => 440 * 2 ** ((n - 69) / 12), clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v;
/** One chord for each place, lowest note first (MIDI numbers). They lead home: the trophy stands in D major. */
export const CHORDS = {
  open: [38, 50, 57, 62, 64, 69], retino: [35, 47, 54, 61, 62, 66], earth: [31, 43, 50, 57, 59, 66], ifdcs: [40, 47, 55, 59, 62, 66], anomaly: [42, 49, 54, 57, 61, 64], curio: [38, 50, 57, 61, 66, 69],
  rail: [33, 45, 52, 59, 62, 64], casefile: [32, 44, 50, 59, 62, 65], win: [38, 50, 57, 62, 66, 69], google: [43, 50, 59, 62, 66, 69], rest: [38, 50, 57, 62, 66],
} as const;
export type Place = keyof typeof CHORDS;
const GLASS = [[1, 1, 2.4], [2.32, .38, 1.5], [4.25, .2, .9], [6.63, .1, .5]];   // how a wine glass rings: partial, strength, seconds

export class Score {
  private out: GainNode; private dry: GainNode; private wet: ConvolverNode; private air: { band: BiquadFilterNode; gain: GainNode; low: GainNode }; private voices: { stop(t: number): void }[] = []; private warm: BiquadFilterNode; private now: Place | null = null; private rub: { o: OscillatorNode; g: GainNode } | null = null; private bend = 0;
  constructor(readonly c: BaseAudioContext) {
    const out = this.out = c.createGain(); out.gain.value = 0; const calm = c.createDynamicsCompressor(); calm.threshold.value = -16; calm.ratio.value = 3; calm.attack.value = .02; calm.release.value = .4; out.connect(calm); calm.connect(c.destination);
    // A large quiet room: noise that dies away, the high end first.
    const n = Math.floor(c.sampleRate * 3.4), hall = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = hall.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const t = i / n, a = .72 - .66 * t; l += (Math.random() * 2 - 1 - l) * a; d[i] = l * (1 - t) ** 3.2 * Math.min(1, i / (c.sampleRate * .012)); } }
    this.wet = c.createConvolver(); this.wet.buffer = hall; const back = c.createGain(); back.gain.value = .85; this.wet.connect(back); back.connect(out); this.dry = c.createGain(); this.dry.connect(out); const send = c.createGain(); send.gain.value = .5; this.dry.connect(send); send.connect(this.wet);
    this.warm = c.createBiquadFilter(); this.warm.type = 'lowpass'; this.warm.frequency.value = 760; this.warm.Q.value = .4; this.warm.connect(this.dry);
    // Air: one long loop of noise through a band that opens with the speed.
    const m = Math.floor(c.sampleRate * 4), wind = c.createBuffer(1, m, c.sampleRate), w = wind.getChannelData(0); let b = 0; for (let i = 0; i < m; i++) { b = b * .985 + (Math.random() * 2 - 1) * .12; w[i] = b * .7 + (Math.random() * 2 - 1) * .1; } for (let i = 0; i < 4800; i++) { const k = i / 4800; w[i] = w[i] * k + w[m - 4800 + i] * (1 - k); }
    const src = c.createBufferSource(); src.buffer = wind; src.loop = true; src.loopEnd = (m - 4800) / c.sampleRate; const band = c.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 260; band.Q.value = .75; const gain = c.createGain(); gain.gain.value = 0; const deep = c.createBiquadFilter(); deep.type = 'lowpass'; deep.frequency.value = 130; const low = c.createGain(); low.gain.value = 0; src.connect(band); band.connect(gain); gain.connect(this.dry); src.connect(deep); deep.connect(low); low.connect(this.dry); src.start(); this.air = { band, gain, low };
  }
  volume(v: number, s = 1.2) { const g = this.out.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + s); }
  /** A new room: the old chord fades into the hall while the new one comes up. */
  place(p: Place, t = this.c.currentTime) {
    if (p === this.now) return; this.now = p; this.voices.forEach(v => v.stop(t)); const c = this.c, notes = CHORDS[p];
    this.voices = notes.map((n, i) => {
      const g = c.createGain(), pan = c.createStereoPanner(), deep = i < 2, f = F(n), level = [.05, .05, .05, .048, .044, .038][i] ?? .03, os: OscillatorNode[] = []; pan.pan.value = deep ? 0 : (i % 2 ? .5 : -.5) * (.6 + i * .06);
      const add = (type: OscillatorType, hz: number, cents: number, a: number, to: AudioNode) => { const o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.value = hz; o.detune.value = cents; v.gain.value = a; o.connect(v); v.connect(to); o.start(t); os.push(o); };
      // Low notes are warm, the upper ones are a wet finger on the rim of a glass, each breathing at its own pace.
      const pad = c.createGain(), rim = c.createGain(); pad.gain.value = 1; rim.gain.value = deep ? 0 : 1; pad.connect(this.warm); rim.connect(this.dry); g.connect(pan); pan.connect(pad); pan.connect(rim);
      add('sawtooth', f, -6, deep ? .5 : .16, g); add('sawtooth', f, 6, deep ? .5 : .16, g); add('sine', f, 0, deep ? .5 : .9, g); if (!deep) { add('sine', f * 2, 3, .28, g); add('sine', f * 3.01, 0, .09, g); } else if (n < 40) add('sine', f * 2, 0, .7, g);
      const slow = c.createOscillator(), dip = c.createGain(); slow.frequency.value = .07 + i * .031; dip.gain.value = level * .32; slow.connect(dip); dip.connect(g.gain); slow.start(t); os.push(slow);
      g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(level, t + i * .12, .85);
      return { stop: (at: number) => { g.gain.cancelScheduledValues(at); g.gain.setTargetAtTime(0, at, .75); dip.gain.setTargetAtTime(0, at, .3); os.forEach(o => o.stop(at + 5)); } };
    });
  }
  /** One tone of glass. */
  ping(n: number, a = .05, delay = 0, side = 0) {
    const c = this.c, t = c.currentTime + delay, f = F(n), pan = c.createStereoPanner(), sum = c.createGain(); pan.pan.value = side; sum.gain.value = a; sum.connect(pan); pan.connect(this.dry); pan.connect(this.wet);
    for (const [k, v, s] of GLASS) { if (f * k > 11000) continue; const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + s); o.connect(g); g.connect(sum); o.start(t); o.stop(t + s + .05); }
  }
  /** Words arrive: three notes of the room's chord, high up. The trophy gets a run of them. */
  arrive(p: Place) {
    const top = CHORDS[p].slice(-3); if (p === 'win') { [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => this.ping(n + 12, .042, i * .1, -.6 + i * .2)); return; }
    [top[0], top[2], top[1]].forEach((n, i) => this.ping(n + 24 - (n > 66 ? 12 : 0), .03, i * .13, [-.45, .4, 0][i]));
  }
  /** Speed of the camera in screens a second. */
  fly(v: number) { const t = this.c.currentTime, s = clamp(v / 2.2) ** .75; this.air.band.frequency.setTargetAtTime(220 + 1250 * s, t, .12); this.air.gain.gain.setTargetAtTime(.34 * s, t, .1); this.air.low.gain.setTargetAtTime(.24 * s, t, .14); this.warm.frequency.setTargetAtTime(760 + 1700 * s, t, .2); }
  /** Two hands pull: a finger on the rim, higher the further they are apart. null lets go. */
  stretch(k: number | null) {
    const c = this.c, t = c.currentTime; if (k === null) { if (this.rub) { const { o, g } = this.rub; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .16); o.stop(t + 1.4); this.rub = null; } return; }
    if (!this.rub) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; g.gain.value = 0; g.gain.setTargetAtTime(.05, t, .12); o.connect(g); g.connect(this.dry); g.connect(this.wet); o.frequency.value = F(62); o.start(); this.rub = { o, g }; this.bend = k; }
    this.rub.o.frequency.setTargetAtTime(F(62 + clamp((k - this.bend) * 9 + 6, 0, 24)), t, .05);
  }
  rest(t = this.c.currentTime) { this.voices.forEach(v => v.stop(t)); this.voices = []; this.now = null; this.stretch(null); this.fly(0); }
}
