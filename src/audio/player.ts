import { midiToFreq } from '../lib/pitch'
import type { Note } from '../lib/tune'

const waves = new WeakMap<BaseAudioContext, PeriodicWave>()
function bowed(c: BaseAudioContext) {
  let w = waves.get(c)
  if (!w) {
    const amps = [0, 0.8, 1, 0.55, 0.6, 0.35, 0.28, 0.2, 0.16, 0.1, 0.08, 0.05]
    w = c.createPeriodicWave(new Float32Array(amps.length), new Float32Array(amps))
    waves.set(c, w)
  }
  return w
}

function voice(c: AudioContext, out: AudioNode, midi: number, at: number, dur: number) {
  const end = at + dur
  const osc = c.createOscillator()
  osc.setPeriodicWave(bowed(c))
  osc.frequency.value = midiToFreq(midi)

  const body = c.createBiquadFilter()
  body.type = 'lowpass'
  body.frequency.value = 4200
  const gain = c.createGain()
  const attack = Math.min(0.035, dur / 4)
  const release = Math.min(0.05, dur / 4)
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(0.3, at + attack)
  gain.gain.linearRampToValueAtTime(0.24, Math.max(at + attack, end - release))
  gain.gain.linearRampToValueAtTime(0, end)

  osc.connect(body).connect(gain).connect(out)
  if (dur > 0.35) {
    const lfo = c.createOscillator()
    const depth = c.createGain()
    lfo.frequency.value = 5.3
    depth.gain.setValueAtTime(0, at)
    depth.gain.linearRampToValueAtTime(9, at + 0.4)
    lfo.connect(depth).connect(osc.detune)
    lfo.start(at)
    lfo.stop(end)
  }
  osc.start(at)
  osc.stop(end + 0.02)
}

export interface Playback {
  /** Stops, returning the position reached in tune seconds. */
  stop(): number
}

interface Options {
  speed: number
  from?: number // tune seconds
  onNote?: (index: number) => void
  onEnd: () => void
}

export function playNotes(c: AudioContext, notes: Note[], { speed, from = 0, onNote, onEnd }: Options): Playback {
  const out = c.createGain()
  out.gain.value = 0.9
  out.connect(c.destination)
  const t0 = c.currentTime + 0.12
  const at = (n: Note) => t0 + (n.start - from) / speed
  const last = notes.at(-1)!
  const endAt = at(last) + last.dur / speed
  const begin = Math.max(0, notes.findIndex((n) => n.start >= from - 0.01))
  let next = begin
  let shown = begin
  let stopped = false

  const tick = () => {
    const now = c.currentTime
    // Background tabs get slow timers, so stay well ahead.
    while (next < notes.length && at(notes[next]) < now + 1.6) {
      const n = notes[next++]
      voice(c, out, n.midi, Math.max(at(n), now), (n.dur / speed) * 0.96)
    }
    let current = -1
    while (shown < notes.length && at(notes[shown]) <= now) current = shown++
    if (current >= 0) onNote?.(current)
    if (now >= endAt) {
      halt()
      onEnd()
    }
  }
  const halt = () => {
    stopped = true
    clearInterval(timer)
    out.gain.setTargetAtTime(0, c.currentTime, 0.015)
    setTimeout(() => out.disconnect(), 150)
  }
  const timer = setInterval(tick, 25)
  return {
    stop() {
      const pos = Math.max(0, from + (c.currentTime - t0) * speed)
      if (!stopped) halt()
      return pos
    },
  }
}
