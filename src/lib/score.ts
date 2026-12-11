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
  extra: number // notes played that should not be there
  missing: number // notes left out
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

interface HeardRun extends Heard { attacks: number }

function heardRuns(heard: Heard[]): HeardRun[] {
  const out: HeardRun[] = []
  for (const n of heard) {
    const prev = out.at(-1)
    const before = out.at(-2)
    // A blip between two stretches of one pitch is a bow change or a misread, not a note.
    const bridge = prev && before && prev.dur < 0.06 && Math.abs(before.midi - n.midi) < 0.5 ? before : null
    if (bridge) out.pop()
    const into = bridge ?? (prev && Math.abs(prev.midi - n.midi) < 0.5 ? prev : null)
    if (into) {
      into.dur = n.start + n.dur - into.start
      if (n.again) into.attacks++
    } else out.push({ ...n, attacks: 1 })
  }
  return out
}

/** Best in-order pairing of expected and heard notes: [expected, heard] index pairs. */
function align(exp: Run[], heard: HeardRun[], semitones: number): { pairs: [number, number][]; extra: number; missing: number } {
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
  let extra = 0
  let missing = 0
  let i = exp.length
  let j = heard.length
  const eq = (a: number, b: number) => Math.abs(a - b) < 1e-6
  while (i || j) {
    const here = cost[i][j]
    if (i && j && eq(here, cost[i - 1][j - 1] + (fits(i - 1, j - 1) ? 0 : exp[i - 1].indices.length + 0.001))) {
      i--
      j--
      if (fits(i, j)) pairs.unshift([i, j])
      // Slurred repeats can't be counted, so too few is let go; too many is certain.
      extra += Math.max(0, heard[j].attacks - exp[i].indices.length)
    } else if (j && eq(here, cost[i][j - 1] + extraCost[j - 1])) {
      j--
      if (heard[j].dur >= ORNAMENT_SEC) extra += heard[j].attacks
    } else {
      i--
      missing += exp[i].indices.length
    }
  }
  return { pairs, extra, missing }
}

export function score(expected: Note[], heard: Heard[], { strictness, tuning, timing }: Tolerance): Result {
  const exp = expectedRuns(expected)
  const got = heardRuns(heard)
  const { pairs, extra, missing } = align(exp, got, tuning / 100 + 1e-9)

  const correct = expected.map(() => false)
  for (const [i] of pairs) for (const k of exp[i].indices) correct[k] = true
  const matched = correct.filter(Boolean).length
  const notes = expected.length ? matched / expected.length : 0

  // Compare the gaps between notes, relative to the player's own overall speed.
  const factor = 1 + timing / 100 + 1e-9
  const ratios: number[] = []
  for (let k = 1; k < pairs.length; k++) {
    const [a, b] = [pairs[k - 1], pairs[k]]
    ratios.push((got[b[1]].start - got[a[1]].start) / (exp[b[0]].start - exp[a[0]].start))
  }
  let rhythm = pairs.length ? 1 : 0
  if (ratios.length > 1) {
    const sorted = [...ratios].sort((x, y) => x - y)
    const mid = sorted.length >> 1
    const pace = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
    rhythm = ratios.filter((r) => r / pace < factor && pace / r < factor).length / ratios.length
  }

  const need = PASS[strictness]
  return { pass: !extra && !missing && notes >= need.notes && rhythm >= need.rhythm, silent: heard.length === 0, extra, missing, notes, rhythm, correct }
}
