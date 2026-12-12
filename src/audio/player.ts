import type { Note } from '../lib/tune'
import { createBus, joins, Stroke } from './violin'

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
  const bus = createBus(c, out)
  const join = joins(notes)
  let stroke: Stroke | null = null // the bow stroke still going, if any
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
      const i = next++
      const n = notes[i]
      const late = at(n) < now
      let how = join[i]
      if (how === 'gap' || late || !stroke) {
        stroke?.cut()
        stroke = new Stroke(c, bus, Math.max(at(n), now))
        how = 'gap'
      }
      const then = i + 1 < notes.length ? join[i + 1] : null
      stroke.play(n.midi, Math.max(at(n), now), n.dur / speed, how, then)
      if (then === null || then === 'gap') stroke = null
    }
    let current = -1
    while (shown < notes.length && at(notes[shown]) <= now) current = shown++
    if (current >= 0) onNote?.(current)
    if (now >= endAt) {
      halt(true)
      onEnd()
    }
  }
  /** At the natural end the room is let ring briefly, still well inside the microphone's echo guard. */
  const halt = (natural = false) => {
    stopped = true
    clearInterval(timer)
    stroke?.cut()
    stroke = null
    out.gain.setTargetAtTime(0, c.currentTime, natural ? 0.06 : 0.015)
    setTimeout(() => out.disconnect(), natural ? 400 : 150)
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
