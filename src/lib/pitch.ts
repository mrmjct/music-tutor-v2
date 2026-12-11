// Monophonic pitch detection: normalised square difference (McLeod & Wyvill).
const MIN_HZ = 180
const MAX_HZ = 2400
const MIN_RMS = 0.004
const MIN_CLARITY = 0.82

export const freqToMidi = (f: number) => 69 + 12 * Math.log2(f / 440)
export const midiToFreq = (m: number) => 440 * 2 ** ((m - 69) / 12)

const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B']
export const noteName = (midi: number) => NAMES[((Math.round(midi) % 12) + 12) % 12]

export interface Frame {
  t: number
  midi: number | null // fractional, so 69.1 is a slightly sharp A
  rms: number
}

export function analyse(buf: Float32Array, sampleRate: number, t: number): Frame {
  let sum = 0
  for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i]
  const rms = Math.sqrt(sum / buf.length)
  const freq = rms < MIN_RMS ? null : detect(buf, sampleRate)
  return { t, midi: freq === null ? null : freqToMidi(freq), rms }
}

function detect(buf: Float32Array, sampleRate: number): number | null {
  const maxLag = Math.min(Math.floor(sampleRate / MIN_HZ) + 2, buf.length >> 1)
  const minLag = Math.floor(sampleRate / MAX_HZ)
  const n = buf.length - maxLag
  const nsdf = new Float32Array(maxLag + 1)
  for (let lag = 0; lag <= maxLag; lag++) {
    let ac = 0
    let m = 0
    for (let i = 0; i < n; i++) {
      const a = buf[i]
      const b = buf[i + lag]
      ac += a * b
      m += a * a + b * b
    }
    nsdf[lag] = m > 0 ? (2 * ac) / m : 0
  }

  // The highest point of each positive hump after the first zero crossing.
  const peaks: number[] = []
  let lag = 1
  while (lag < maxLag && nsdf[lag] > 0) lag++
  while (lag < maxLag) {
    while (lag < maxLag && nsdf[lag] <= 0) lag++
    let best = -1
    while (lag < maxLag && nsdf[lag] > 0) {
      if (best < 0 || nsdf[lag] > nsdf[best]) best = lag
      lag++
    }
    if (best >= minLag && best < maxLag - 1) peaks.push(best)
  }
  if (!peaks.length) return null
  const top = Math.max(...peaks.map((p) => nsdf[p]))
  if (top < MIN_CLARITY) return null
  const p = peaks.find((q) => nsdf[q] >= top * 0.92)!
  const a = nsdf[p - 1]
  const b = nsdf[p]
  const c = nsdf[p + 1]
  const denom = a - 2 * b + c
  return sampleRate / (p + (denom ? (a - c) / (2 * denom) : 0))
}
