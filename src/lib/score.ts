import { ORNAMENT_SEC, PASS, type Strictness } from './config'
import type { Heard } from './transcribe'
import type { Note } from './tune'

export interface Tolerance {
  strictness: Strictness
  tuning: number // cents sharp or flat
  timing: number // percent too long
}

export interface Result {
  pass: boolean
  silent: boolean
  notes: number // 0–1
  rhythm: number // 0–1
  correct: boolean[] // one per expected note
}

interface Run { midi: number; start: number; indices: number[] }

/** Repeated notes at one pitch can't be told apart by ear alone, so treat them as one. */
function expectedRuns(notes: Note[]): Run[] {
  const out: Run[] = []
  notes.forEach((n, i) => {
    const prev = out.at(-1)
    if (prev?.midi === n.midi) prev.indices.push(i)
    else out.push({ midi: n.midi, start: n.start, indices: [i] })
  })
  return out
}

function heardRuns(heard: Heard[]): Heard[] {
  const out: Heard[] = []
  for (const n of heard) {
    const prev = out.at(-1)
    const before = out.at(-2)
    // A blip between two stretches of one pitch is a bow change or a misread, not a note.
    const bridge = prev && before && prev.dur < 0.06 && Math.abs(before.midi - n.midi) < 0.5 ? before : null
    if (bridge) out.pop()
    const into = bridge ?? (prev && Math.abs(prev.midi - n.midi) < 0.5 ? prev : null)
    if (into) into.dur = n.start + n.dur - into.start
    else out.push({ ...n })
  }
  return out
}

/** Best in-order pairing of expected and heard notes: [expected, heard] index pairs. */
function align(exp: Run[], heard: Heard[], semitones: number): [number, number][] {
  const extraCost = heard.map((h) => (h.dur < ORNAMENT_SEC ? 0.01 : 0.5))
  const fits = (i: number, j: number) => Math.abs(exp[i].midi - heard[j].midi) <= semitones
  const cost = Array.from({ length: exp.length + 1 }, () => new Float64Array(heard.length + 1))
  for (let i = 0; i <= exp.length; i++) {
    for (let j = 0; j <= heard.length; j++) {
      if (!i && !j) continue
      let c = Infinity
      if (i) c = cost[i - 1][j] + exp[i - 1].indices.length
      if (j) c = Math.min(c, cost[i][j - 1] + extraCost[j - 1])
      if (i && j) c = Math.min(c, cost[i - 1][j - 1] + (fits(i - 1, j - 1) ? 0 : exp[i - 1].indices.length + 0.001))
      cost[i][j] = c
    }
  }
  const pairs: [number, number][] = []
  let i = exp.length
  let j = heard.length
  const eq = (a: number, b: number) => Math.abs(a - b) < 1e-6
  while (i || j) {
    const here = cost[i][j]
    if (i && j && eq(here, cost[i - 1][j - 1] + (fits(i - 1, j - 1) ? 0 : exp[i - 1].indices.length + 0.001))) {
      i--
      j--
      if (fits(i, j)) pairs.unshift([i, j])
    } else if (j && eq(here, cost[i][j - 1] + extraCost[j - 1])) {
      j--
    } else i--
  }
  return pairs
}

export function score(expected: Note[], heard: Heard[], { strictness, tuning, timing }: Tolerance): Result {
  const exp = expectedRuns(expected)
  const got = heardRuns(heard)
  const semitones = tuning / 100 + 1e-9
  const pairs = align(exp, got, semitones)
  const fits = (i: number, h: Heard) => Math.abs(exp[i].midi - h.midi) <= semitones

  // What was heard for each pair. A run of one pitch broken up by other notes began at its first piece, not the one paired.
  const played = pairs.map(([i, j], k) => {
    const between = got.slice(k ? pairs[k - 1][1] + 1 : 0, pairs[k + 1]?.[1])
    const first = between.find((h) => fits(i, h) && h.dur >= ORNAMENT_SEC) ?? got[j]
    return { run: exp[i], start: first.start, others: between.filter((h) => !fits(i, h) && h.dur >= ORNAMENT_SEC) }
  })

  // Compare the gaps between notes, relative to the player's own overall speed.
  const factor = 1 + timing / 100 + 1e-9
  const ratios = played.slice(1).map((b, k) => (b.start - played[k].start) / (b.run.start - played[k].run.start))
  const sorted = [...ratios].sort((x, y) => x - y)
  const mid = sorted.length >> 1
  const end = (n?: { start: number; dur: number }) => (n ? n.start + n.dur : 0)
  const pace = sorted.length < 2 ? (end(got.at(-1)) - (got[0]?.start ?? 0)) / (end(expected.at(-1)) - (expected[0]?.start ?? 0))
    : sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
  const rhythm = !pairs.length ? 0 : ratios.length < 2 ? 1
    : ratios.filter((r) => r / pace < factor && pace / r < factor).length / ratios.length

  // Where each pair puts the phrase's start. A run that begins with a wrong note seems late, so its neighbours are asked too.
  const offsets = played.map((p) => p.start - p.run.start * pace)
  const offsetNear = (k: number) => {
    const from = Math.max(0, Math.min(k - 1, offsets.length - 3))
    const near = offsets.slice(from, from + 3).sort((x, y) => x - y)
    return near.length < 3 ? near[0] : near[1]
  }

  const correct = expected.map(() => false)
  for (const [at, { run, others }] of played.entries()) {
    for (const k of run.indices) {
      // Within repeats of one pitch, a note is wrong if another pitch was sounding when it was due.
      const due = offsetNear(at) + (expected[k].start + expected[k].dur * 0.6) * pace
      correct[k] = run.indices.length === 1 || !others.some((h) => h.start <= due && due < end(h))
    }
  }
  const notes = expected.length ? correct.filter(Boolean).length / expected.length : 0

  const need = PASS[strictness]
  return { pass: notes >= need.notes && rhythm >= need.rhythm, silent: heard.length === 0, notes, rhythm, correct }
}
