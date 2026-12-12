import { midiToFreq } from '../lib/pitch'
import type { Note } from '../lib/tune'

/**
 * A synthesised violin: a sawtooth (the shape a bow drives a string into) through fixed body
 * resonances, played as connected bow strokes rather than separate notes.
 * Levels and frequencies are starting points, tuned by ear.
 */

/** How a note follows the one before: after a rest, with a new bow, or slurred in the same bow. */
export type Join = 'gap' | 'bow' | 'slur'

const GAP_SEC = 0.01 // in tune seconds; a shorter break than this is just a bow change

export function joins(notes: Note[]): Join[] {
  return notes.map((n, i) => {
    const prev = notes[i - 1]
    if (!prev || n.start - (prev.start + prev.dur) > GAP_SEC) return 'gap'
    return n.slurred ? 'slur' : 'bow'
  })
}

// The body: a bass roll-off, the main wood and air modes, a dip, the bridge hill, a gentle top.
const BODY: [BiquadFilterType, number, number, number][] = [
  ['highpass', 190, 0.7, 0],
  ['peaking', 280, 4, 5],
  ['peaking', 480, 4, 4],
  ['peaking', 560, 5, 3],
  ['peaking', 1100, 2, -4],
  ['peaking', 2800, 1.2, 5],
  ['lowpass', 5500, 0.5, 0],
]
const WET = 0.15 // reverb level
const ROOM_SEC = 0.7

const LEVEL = 0.18 // a note's peak gain, before the body
const SUSTAIN = 0.85 // of the peak, by the end of a note
const ATTACK = 0.03
const RELEASE = 0.06
const BOW_DIP = 0.35 // of the level, at a bow change
const DIP_SEC = 0.025
const GLIDE = { slur: 0.02, bow: 0.005 }
const VIBRATO = { minNote: 0.3, delay: 0.15, rise: 0.25, cents: [12, 18], rate: [5, 5.8], drift: 0.3 }
const DETUNE_CENTS = 4
const LEVEL_DB = 1
const NOISE = { level: 0.25, hz: 3000, sec: 0.035 }

const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo)

function cached<T>(make: (c: BaseAudioContext) => T) {
  const store = new WeakMap<BaseAudioContext, T>()
  return (c: BaseAudioContext) => {
    let v = store.get(c)
    if (v === undefined) store.set(c, (v = make(c)))
    return v
  }
}

/** A small room: decaying noise, different in each ear. */
const room = cached((c) => {
  const len = Math.round(c.sampleRate * ROOM_SEC)
  const buf = c.createBuffer(2, len, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-6.9 * i) / len) // −60 dB at the end
  }
  return buf
})

const noise = cached((c) => {
  const buf = c.createBuffer(1, Math.round(c.sampleRate / 2), c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return buf
})

/** The body and room every note of one playback goes through. Returns where notes connect. */
export function createBus(c: AudioContext, dest: AudioNode): AudioNode {
  const input = c.createGain()
  let node: AudioNode = input
  for (const [type, freq, q, gain] of BODY) {
    const f = c.createBiquadFilter()
    f.type = type
    f.frequency.value = freq
    f.Q.value = q
    f.gain.value = gain
    node = node.connect(f)
  }
  node.connect(dest)
  const verb = c.createConvolver()
  verb.buffer = room(c)
  const wet = c.createGain()
  wet.gain.value = WET
  node.connect(verb).connect(wet).connect(dest)
  return input
}

/** The scratch of the bow biting at the start of a stroke. */
function bite(c: AudioContext, bus: AudioNode, at: number, level: number) {
  const src = c.createBufferSource()
  src.buffer = noise(c)
  const band = c.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = NOISE.hz
  band.Q.value = 1
  const g = c.createGain()
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(level * NOISE.level, at + 0.005)
  g.gain.linearRampToValueAtTime(0, at + NOISE.sec)
  src.connect(band).connect(g).connect(bus)
  src.start(at, Math.random() * 0.4)
  src.stop(at + NOISE.sec + 0.01)
}

/**
 * One bow stroke: a run of notes with no rest between them, on one oscillator.
 * Give it every note in order with `play`, saying how the next note joins this one.
 */
export class Stroke {
  private readonly c: AudioContext
  private readonly bus: AudioNode
  private readonly osc: OscillatorNode
  private readonly amp: GainNode
  private readonly vib: GainNode
  private readonly lfos: OscillatorNode[]
  private freq = 0

  constructor(c: AudioContext, bus: AudioNode, at: number) {
    this.c = c
    this.bus = bus
    this.osc = c.createOscillator()
    this.osc.type = 'sawtooth'
    this.amp = c.createGain()
    this.amp.gain.setValueAtTime(0, at)
    this.osc.connect(this.amp).connect(bus)

    // Vibrato whose speed wanders a little; its depth is set note by note.
    const lfo = c.createOscillator()
    lfo.frequency.value = rand(VIBRATO.rate[0], VIBRATO.rate[1])
    const drift = c.createOscillator()
    drift.frequency.value = 0.3
    const driftDepth = c.createGain()
    driftDepth.gain.value = VIBRATO.drift
    drift.connect(driftDepth).connect(lfo.frequency)
    this.vib = c.createGain()
    this.vib.gain.setValueAtTime(0, at)
    lfo.connect(this.vib).connect(this.osc.detune)

    this.lfos = [lfo, drift]
    for (const o of [this.osc, ...this.lfos]) o.start(at)
  }

  /** Plays one note from `at` for `dur` seconds. `next` says what follows it: null ends the stroke. */
  play(midi: number, at: number, dur: number, join: Join, next: Join | null) {
    const { c, osc, amp, vib } = this
    const end = at + dur
    const freq = midiToFreq(midi)
    const level = LEVEL * 10 ** (rand(-LEVEL_DB, LEVEL_DB) / 20)

    // Pitch: a quick glide from the note before, and a slightly different tuning each time.
    if (join === 'gap') osc.frequency.setValueAtTime(freq, at)
    else {
      osc.frequency.setValueAtTime(this.freq, at)
      osc.frequency.exponentialRampToValueAtTime(freq, at + Math.min(GLIDE[join], dur / 3))
    }
    osc.detune.setValueAtTime(rand(-DETUNE_CENTS, DETUNE_CENTS), at)
    this.freq = freq

    // Loudness: swell in, ease off, then dip for a new bow, carry on into a slur, or let go.
    const attack = Math.min(ATTACK, dur / 3)
    const tail = next === 'bow' ? Math.min(DIP_SEC, dur / 3) : 0
    amp.gain.linearRampToValueAtTime(level, at + attack)
    amp.gain.linearRampToValueAtTime(level * SUSTAIN, end - tail)
    if (next === 'bow') amp.gain.linearRampToValueAtTime(level * BOW_DIP, end)
    if (join !== 'slur') bite(c, this.bus, at, level)

    // Vibrato only on held notes, and only once the note has settled.
    if (dur >= VIBRATO.minNote) {
      const depth = rand(VIBRATO.cents[0], VIBRATO.cents[1])
      const full = Math.min(at + VIBRATO.delay + VIBRATO.rise, end - 0.05)
      vib.gain.setValueAtTime(0, at + VIBRATO.delay)
      vib.gain.linearRampToValueAtTime(depth, full)
      vib.gain.setValueAtTime(depth, end - 0.05)
      vib.gain.linearRampToValueAtTime(0, end)
    }

    if (next === null || next === 'gap') {
      const release = Math.min(RELEASE, dur / 3)
      amp.gain.linearRampToValueAtTime(0, end + release)
      this.stop(end + release + 0.02)
    }
  }

  /** Cuts the stroke off now, for a pause or a late note. Only for a stroke that has not ended. */
  cut() {
    const now = this.c.currentTime
    const g = this.amp.gain
    if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(now)
    else g.cancelScheduledValues(now)
    g.setTargetAtTime(0, now, 0.01)
    this.stop(now + 0.08)
  }

  private stop(at: number) {
    for (const o of [this.osc, ...this.lfos]) o.stop(at)
  }
}
