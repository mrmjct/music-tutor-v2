import { midiToFreq } from '../src/lib/pitch'

/** A rough bowed fiddle: rich harmonics, soft attack, vibrato, background noise. */
export function fiddle(notes: { midi: number; start: number; dur: number }[], sr = 44100, { pace = 1, vibrato = 0.15, noise = 0.004 } = {}) {
  const end = Math.max(...notes.map((n) => (n.start + n.dur) * pace))
  const out = new Float32Array(Math.ceil((end + 2.5) * sr))
  let seed = 1
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
  for (let i = 0; i < out.length; i++) out[i] = noise * rand()
  const amps = [0.6, 1, 0.5, 0.6, 0.3, 0.25, 0.15]
  for (const n of notes) {
    const from = Math.round((0.3 + n.start * pace) * sr)
    const len = Math.round(n.dur * pace * 0.96 * sr)
    let phase = 0
    for (let i = 0; i < len && from + i < out.length; i++) {
      const t = i / sr
      const env = Math.min(1, t / 0.03, (len - i) / (0.03 * sr))
      phase += (2 * Math.PI * midiToFreq(n.midi + vibrato * Math.sin(2 * Math.PI * 5.5 * t))) / sr
      for (let k = 0; k < amps.length; k++) out[from + i] += 0.06 * env * amps[k] * Math.sin((k + 1) * phase)
    }
  }
  return out
}
