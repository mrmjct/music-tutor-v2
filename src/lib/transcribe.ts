import { END_SILENCE_SEC, HOP, MIN_MAX_ATTEMPT_SEC, NO_SOUND_SEC, RING_RATIO, WINDOW } from './config'
import { analyse, type Frame } from './pitch'

export interface Heard {
  midi: number // fractional
  start: number
  dur: number
  again?: boolean // a clear fresh attack on the pitch already sounding
}

const SAME = 0.6 // semitones
const GAP = 0.12 // seconds a note may drop out for
const DIP = 0.35 // loudness must fall below this share of the note's peak, then recover, to be a new attack
const CONFIRM = 3 // frames before a new pitch counts

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1]

/** Turn pitch readings into notes. */
export function transcribe(frames: Frame[]): Heard[] {
  const peak = Math.max(0, ...frames.map((f) => f.rms))
  const notes: { pitches: number[]; start: number; end: number; again: boolean }[] = []
  let cur: (typeof notes)[number] | null = null
  let pending: Frame[] = []
  let loud = 0
  let quiet = 0
  for (const f of frames) {
    quiet = Math.min(quiet, f.rms)
    if (f.midi === null || f.rms < peak * RING_RATIO) continue
    const same = cur !== null && Math.abs(f.midi - median(cur.pitches.slice(-15))) <= SAME
    if (same && quiet < loud * DIP && f.rms > loud * (DIP + 0.1)) {
      cur = { pitches: [f.midi], start: f.t, end: f.t, again: true }
      notes.push(cur)
      loud = quiet = f.rms
      pending = []
      continue
    }
    if (cur && same && f.t - cur.end < GAP) {
      if (f.rms >= loud) loud = quiet = f.rms
      cur.pitches.push(f.midi)
      cur.end = f.t
      pending = []
      continue
    }
    const last = pending.at(-1)
    if (last && (Math.abs(last.midi! - f.midi) > SAME || f.t - last.t > 0.05)) pending = []
    pending.push(f)
    if (pending.length >= CONFIRM) {
      cur = { pitches: pending.map((p) => p.midi!), start: pending[0].t, end: f.t, again: false }
      notes.push(cur)
      loud = quiet = f.rms
      pending = []
    }
  }
  return notes.map((n) => ({ midi: median(n.pitches), start: n.start, dur: n.end - n.start + HOP / 44100, again: n.again }))
}

/** Feeds raw samples through pitch detection. */
export class PitchStream {
  private readonly sampleRate: number
  private readonly window = new Float32Array(WINDOW)
  private filled = 0
  private fresh = 0
  private count = 0

  constructor(sampleRate: number) {
    this.sampleRate = sampleRate
  }

  push(samples: Float32Array): Frame[] {
    const out: Frame[] = []
    for (let i = 0; i < samples.length; ) {
      const n = Math.min(samples.length - i, HOP - this.fresh)
      this.window.copyWithin(0, n)
      this.window.set(samples.subarray(i, i + n), WINDOW - n)
      i += n
      this.count += n
      this.filled = Math.min(WINDOW, this.filled + n)
      this.fresh += n
      if (this.fresh === HOP) {
        this.fresh = 0
        if (this.filled === WINDOW) out.push(analyse(this.window, this.sampleRate, this.count / this.sampleRate))
      }
    }
    return out
  }
}

/** Collects one attempt and decides when it is over. */
export class Attempt {
  readonly frames: Frame[] = []
  started = false
  private readonly phraseSec: number
  private readonly endSilence: number
  private run = 0
  private startT = 0
  private lastT = 0
  private peak = 0

  /** Both in seconds at the speed the phrase was played. */
  constructor(phraseSec: number, longestRest = 0) {
    this.phraseSec = phraseSec
    this.endSilence = Math.max(END_SILENCE_SEC, longestRest * 1.5 + 0.4)
  }

  /** Returns true once the attempt has finished. */
  push(f: Frame): boolean {
    this.frames.push(f)
    if (f.midi !== null) this.peak = Math.max(this.peak, f.rms)
    const sounding = f.midi !== null && f.rms >= this.peak * RING_RATIO
    this.run = sounding ? this.run + 1 : 0
    if (sounding) this.lastT = f.t
    if (!this.started) {
      if (this.run >= 5) {
        this.started = true
        this.startT = f.t
      }
      return !this.started && f.t > Math.max(NO_SOUND_SEC, this.phraseSec + 4)
    }
    return f.t - this.lastT > this.endSilence || f.t - this.startT > Math.max(MIN_MAX_ATTEMPT_SEC, this.phraseSec * 3)
  }
}
