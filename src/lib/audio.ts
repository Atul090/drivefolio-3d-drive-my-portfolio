/**
 * All sound is synthesised with the Web Audio API: nothing to download, no
 * licences to track. The graph is built on the first user gesture (the Start
 * button) because browsers keep audio suspended until then.
 *
 *   engine    two oscillators (saw + sub square) → soft clip → low-pass, pitch and
 *             cutoff follow speed; a band-passed noise layer for exhaust rumble
 *   tyres     band-passed noise, level ∝ speed while grounded
 *   wind      high band-passed noise, level ∝ speed²
 *   impacts   noise burst + low sine thump, scaled by how hard the solver
 *             changed the car's velocity
 *   stunts    short chimes and a boost sweep
 *   ambience  breeze, bird chirps by day, crickets by night, following the
 *             theme's lamp value
 *   horn      two detuned saws while H is held
 *
 * Levels are set with setTargetAtTime so nothing clicks, and the whole mix
 * runs through a compressor. The context is suspended while the tab is hidden
 * or sound is off.
 */

const KEY = 'ads:sound'

function readSetting(): boolean {
  try {
    const v = localStorage.getItem(KEY)
    return v === null ? true : v === '1'
  } catch {
    return true
  }
}

function writeSetting(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? '1' : '0')
  } catch {
    /* ignore */
  }
}

export type EngineState = { speed: number; throttle: boolean; boost: boolean; grounded: boolean }
export type Chime = 'boost' | 'loop' | 'hoop' | 'air' | 'pin'

/** Paul Kellet's pink-noise approximation, 2 s, looped by every noise source. */
function makeNoise(ctx: AudioContext): AudioBuffer {
  const len = ctx.sampleRate * 2
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = buf.getChannelData(0)
  let b0 = 0
  let b1 = 0
  let b2 = 0
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1
    b0 = 0.99765 * b0 + w * 0.099046
    b1 = 0.963 * b1 + w * 0.2965164
    b2 = 0.57 * b2 + w * 1.0526913
    d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11
  }
  return buf
}

function softClip(): Float32Array<ArrayBuffer> {
  const n = 256
  const curve = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1
    curve[i] = Math.tanh(x * 2.2)
  }
  return curve
}

class AudioEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private noise: AudioBuffer | null = null
  private enabled = readSetting()
  private started = false
  private lamp = 0
  private lastImpact = 0
  private birdTimer: ReturnType<typeof setTimeout> | null = null

  private eng: { a: OscillatorNode; b: OscillatorNode; filter: BiquadFilterNode; gain: GainNode; exGain: GainNode } | null = null
  private tyreGain: GainNode | null = null
  private windGain: GainNode | null = null
  private cricketGain: GainNode | null = null
  private horn: { a: OscillatorNode; b: OscillatorNode; gain: GainNode } | null = null

  get isEnabled() {
    return this.enabled
  }

  /** Call from a user gesture (the Start button). */
  unlock() {
    this.started = true
    if (this.enabled) this.ensure()
  }

  setEnabled(on: boolean) {
    this.enabled = on
    writeSetting(on)
    if (on) {
      if (this.started) this.ensure()
    } else void this.ctx?.suspend()
  }

  private ensure(): AudioContext | null {
    if (!this.enabled || !this.started) return null
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return this.ctx
    }
    if (typeof AudioContext === 'undefined') return null
    const ctx = new AudioContext()
    this.ctx = ctx
    this.master = new GainNode(ctx, { gain: 0.9 })
    const comp = new DynamicsCompressorNode(ctx, { threshold: -18, ratio: 4, attack: 0.004, release: 0.18 })
    this.master.connect(comp).connect(ctx.destination)
    this.noise = makeNoise(ctx)
    this.buildEngine(ctx)
    this.buildAmbient(ctx)
    void ctx.resume()
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return
      if (document.hidden) void this.ctx.suspend()
      else if (this.enabled) void this.ctx.resume()
    })
    return ctx
  }

  private get live(): AudioContext | null {
    return this.ctx && this.ctx.state === 'running' && this.master ? this.ctx : null
  }

  private noiseSource(ctx: AudioContext) {
    const src = new AudioBufferSourceNode(ctx, { buffer: this.noise, loop: true })
    src.start()
    return src
  }

  private buildEngine(ctx: AudioContext) {
    const master = this.master!
    const a = new OscillatorNode(ctx, { type: 'sawtooth', frequency: 60 })
    const b = new OscillatorNode(ctx, { type: 'square', frequency: 30 })
    const bGain = new GainNode(ctx, { gain: 0.45 })
    const shaper = new WaveShaperNode(ctx, { curve: softClip(), oversample: '2x' })
    const filter = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 400, Q: 1.1 })
    const gain = new GainNode(ctx, { gain: 0 })
    a.connect(shaper)
    b.connect(bGain).connect(shaper)
    shaper.connect(filter).connect(gain).connect(master)
    a.start()
    b.start()

    const exF = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 110, Q: 0.9 })
    const exGain = new GainNode(ctx, { gain: 0 })
    this.noiseSource(ctx).connect(exF).connect(exGain).connect(master)

    const tyF = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 900, Q: 0.6 })
    this.tyreGain = new GainNode(ctx, { gain: 0 })
    this.noiseSource(ctx).connect(tyF).connect(this.tyreGain).connect(master)

    const wiF = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 2400, Q: 0.5 })
    this.windGain = new GainNode(ctx, { gain: 0 })
    this.noiseSource(ctx).connect(wiF).connect(this.windGain).connect(master)

    this.eng = { a, b, filter, gain, exGain }
  }

  private buildAmbient(ctx: AudioContext) {
    const master = this.master!
    // Breeze: low noise with a slow swell.
    const brF = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 380 })
    const brGain = new GainNode(ctx, { gain: 0.03 })
    this.noiseSource(ctx).connect(brF).connect(brGain).connect(master)
    const lfo = new OscillatorNode(ctx, { type: 'sine', frequency: 0.07 })
    const lfoGain = new GainNode(ctx, { gain: 0.014 })
    lfo.connect(lfoGain).connect(brGain.gain)
    lfo.start()

    // Crickets: two pulsed tones, left and right, gated by the lamp value.
    this.cricketGain = new GainNode(ctx, { gain: 0 })
    this.cricketGain.connect(master)
    for (const [f, rate, pan] of [
      [4300, 23, -0.6],
      [3900, 17, 0.6],
    ] as const) {
      const o = new OscillatorNode(ctx, { type: 'sine', frequency: f })
      const am = new GainNode(ctx, { gain: 0 })
      const pulse = new OscillatorNode(ctx, { type: 'square', frequency: rate })
      const pulseGain = new GainNode(ctx, { gain: 0.5 })
      const dc = new ConstantSourceNode(ctx, { offset: 0.5 })
      pulse.connect(pulseGain).connect(am.gain)
      dc.connect(am.gain)
      const p = new StereoPannerNode(ctx, { pan })
      o.connect(am).connect(p).connect(this.cricketGain)
      o.start()
      pulse.start()
      dc.start()
    }

    this.scheduleBird()
  }

  private scheduleBird() {
    if (this.birdTimer) clearTimeout(this.birdTimer)
    this.birdTimer = setTimeout(
      () => {
        this.chirp()
        this.scheduleBird()
      },
      2500 + Math.random() * 6500,
    )
  }

  private chirp() {
    const ctx = this.live
    if (!ctx) return
    const day = 1 - this.lamp
    if (day < 0.3) return
    const t0 = ctx.currentTime
    const n = 2 + Math.floor(Math.random() * 3)
    const base = 2300 + Math.random() * 900
    const pan = new StereoPannerNode(ctx, { pan: Math.random() * 1.6 - 0.8 })
    pan.connect(this.master!)
    for (let i = 0; i < n; i++) {
      const t = t0 + i * 0.17
      const o = new OscillatorNode(ctx, { type: 'sine', frequency: base })
      o.frequency.setValueAtTime(base, t)
      o.frequency.linearRampToValueAtTime(base * 1.35, t + 0.05)
      o.frequency.linearRampToValueAtTime(base * 1.1, t + 0.11)
      const g = new GainNode(ctx, { gain: 0 })
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.045 * day, t + 0.02)
      g.gain.linearRampToValueAtTime(0, t + 0.12)
      o.connect(g).connect(pan)
      o.start(t)
      o.stop(t + 0.14)
    }
  }

  /** Called every physics step by the car. */
  update(s: EngineState) {
    const ctx = this.live
    if (!ctx || !this.eng || !this.tyreGain || !this.windGain) return
    const t = ctx.currentTime
    const spd = Math.min(1.5, Math.abs(s.speed) / 21)
    const rpm = 0.1 + spd * 0.9 + (s.throttle ? 0.06 : 0)
    const f = 46 + rpm * 140
    this.eng.a.frequency.setTargetAtTime(f, t, 0.09)
    this.eng.b.frequency.setTargetAtTime(f / 2, t, 0.09)
    this.eng.filter.frequency.setTargetAtTime(260 + rpm * 1300 + (s.boost ? 700 : 0), t, 0.12)
    this.eng.gain.gain.setTargetAtTime((0.045 + rpm * 0.075) * (s.throttle ? 1 : 0.7), t, 0.15)
    this.eng.exGain.gain.setTargetAtTime(0.02 + rpm * 0.04, t, 0.15)
    this.tyreGain.gain.setTargetAtTime(s.grounded ? Math.min(1, Math.abs(s.speed) / 16) * 0.12 : 0, t, 0.1)
    this.windGain.gain.setTargetAtTime(spd * spd * 0.1, t, 0.15)
  }

  /** Called every frame with the theme's lamp value (0 day … 1 night). */
  ambient(lamp: number) {
    this.lamp = lamp
    const ctx = this.live
    if (!ctx || !this.cricketGain) return
    this.cricketGain.gain.setTargetAtTime(lamp * 0.014, ctx.currentTime, 0.5)
  }

  /** Collision. `strength` 0..1. */
  impact(strength: number) {
    const ctx = this.live
    if (!ctx) return
    const now = performance.now()
    if (now - this.lastImpact < 80) return
    this.lastImpact = now
    const v = Math.min(1, Math.max(0, strength))
    const t = ctx.currentTime
    const master = this.master!

    const src = new AudioBufferSourceNode(ctx, { buffer: this.noise })
    const lp = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 500 + v * 1800, Q: 0.8 })
    const g = new GainNode(ctx, { gain: 0.0001 })
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.08 + v * 0.55, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12 + v * 0.18)
    src.connect(lp).connect(g).connect(master)
    src.start(t)
    src.stop(t + 0.4)

    const o = new OscillatorNode(ctx, { type: 'sine', frequency: 95 })
    o.frequency.exponentialRampToValueAtTime(38, t + 0.16)
    const og = new GainNode(ctx, { gain: 0.0001 })
    og.gain.setValueAtTime(0.1 + v * 0.55, t)
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
    o.connect(og).connect(master)
    o.start(t)
    o.stop(t + 0.25)
  }

  /** Landing after a jump. */
  land(strength: number) {
    this.impact(strength * 0.8)
    const ctx = this.live
    if (!ctx) return
    // A little suspension "boing".
    const t = ctx.currentTime
    const o = new OscillatorNode(ctx, { type: 'triangle', frequency: 180 })
    o.frequency.exponentialRampToValueAtTime(120, t + 0.25)
    const g = new GainNode(ctx, { gain: 0.0001 })
    g.gain.setValueAtTime(0.12 * Math.min(1, strength), t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3)
    o.connect(g).connect(this.master!)
    o.start(t)
    o.stop(t + 0.32)
  }

  chime(kind: Chime) {
    const ctx = this.live
    if (!ctx) return
    const master = this.master!
    const t0 = ctx.currentTime
    const tone = (freq: number, at: number, dur: number, gain: number, type: OscillatorType = 'triangle') => {
      const o = new OscillatorNode(ctx, { type, frequency: freq })
      const g = new GainNode(ctx, { gain: 0.0001 })
      g.gain.setValueAtTime(0.0001, at)
      g.gain.exponentialRampToValueAtTime(gain, at + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
      o.connect(g).connect(master)
      o.start(at)
      o.stop(at + dur + 0.02)
    }
    switch (kind) {
      case 'boost': {
        const o = new OscillatorNode(ctx, { type: 'sine', frequency: 280 })
        o.frequency.exponentialRampToValueAtTime(1150, t0 + 0.35)
        const g = new GainNode(ctx, { gain: 0.0001 })
        g.gain.setValueAtTime(0.0001, t0)
        g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.03)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45)
        o.connect(g).connect(master)
        o.start(t0)
        o.stop(t0 + 0.5)
        const src = new AudioBufferSourceNode(ctx, { buffer: this.noise })
        const bp = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 500, Q: 1.2 })
        bp.frequency.exponentialRampToValueAtTime(3200, t0 + 0.4)
        const ng = new GainNode(ctx, { gain: 0.0001 })
        ng.gain.setValueAtTime(0.0001, t0)
        ng.gain.exponentialRampToValueAtTime(0.3, t0 + 0.05)
        ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5)
        src.connect(bp).connect(ng).connect(master)
        src.start(t0)
        src.stop(t0 + 0.55)
        break
      }
      case 'loop':
        ;[523, 659, 784, 1046].forEach((f, i) => tone(f, t0 + i * 0.09, 0.22, 0.18))
        break
      case 'hoop':
        tone(880, t0, 0.16, 0.18)
        tone(1320, t0 + 0.13, 0.26, 0.18)
        break
      case 'air':
        tone(660, t0, 0.2, 0.12, 'sine')
        break
      case 'pin': {
        const src = new AudioBufferSourceNode(ctx, { buffer: this.noise })
        const hp = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 1500 })
        const g = new GainNode(ctx, { gain: 0.0001 })
        g.gain.setValueAtTime(0.25, t0)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05)
        src.connect(hp).connect(g).connect(master)
        src.start(t0)
        src.stop(t0 + 0.08)
        const o = new OscillatorNode(ctx, { type: 'sine', frequency: 620 })
        o.frequency.exponentialRampToValueAtTime(300, t0 + 0.07)
        const og = new GainNode(ctx, { gain: 0.0001 })
        og.gain.setValueAtTime(0.15, t0)
        og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08)
        o.connect(og).connect(master)
        o.start(t0)
        o.stop(t0 + 0.1)
        break
      }
    }
  }

  /** UI click. */
  click() {
    const ctx = this.live
    if (!ctx) return
    const t = ctx.currentTime
    const o = new OscillatorNode(ctx, { type: 'sine', frequency: 1800 })
    const g = new GainNode(ctx, { gain: 0.0001 })
    g.gain.setValueAtTime(0.1, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03)
    o.connect(g).connect(this.master!)
    o.start(t)
    o.stop(t + 0.04)
  }

  setHorn(on: boolean) {
    const ctx = this.live
    if (!ctx) return
    const t = ctx.currentTime
    if (on && !this.horn) {
      const a = new OscillatorNode(ctx, { type: 'sawtooth', frequency: 370 })
      const b = new OscillatorNode(ctx, { type: 'sawtooth', frequency: 466 })
      const lp = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1400, Q: 0.7 })
      const gain = new GainNode(ctx, { gain: 0.0001 })
      a.connect(lp)
      b.connect(lp)
      lp.connect(gain).connect(this.master!)
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(0.16, t + 0.03)
      a.start()
      b.start()
      this.horn = { a, b, gain }
    } else if (!on && this.horn) {
      const h = this.horn
      this.horn = null
      h.gain.gain.cancelScheduledValues(t)
      h.gain.gain.setValueAtTime(h.gain.gain.value, t)
      h.gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08)
      h.a.stop(t + 0.1)
      h.b.stop(t + 0.1)
    }
  }
}

export const audio = new AudioEngine()
