import type { Bar, Note, ParsedTune } from './tune'

export interface Phrase {
  notes: Note[] // start times count from the phrase's first note
  length: number // seconds at full speed, to the end of the last note
  loop: number // seconds from one start to the next when repeated in time, written rests included
}

/** Group written bars into phrases of `size` bars that never cross a section. */
export function makePhrases(tune: ParsedTune, size: number): Phrase[] {
  const first = new Map<number, Note>()
  for (const n of tune.notes) if (!first.has(n.char)) first.set(n.char, n)

  const sections: Bar[][] = []
  for (const bar of tune.bars) {
    const prev = sections.at(-1)
    // A lone pickup written before |: belongs to the section it leads into.
    const pickup = prev?.length === 1 && isPartial(prev[0], tune) && bar.opensRepeat
    if (!prev || (bar.sectionStart && !pickup)) sections.push([bar])
    else prev.push(bar)
  }

  return sections.flatMap((bars) => {
    const lead = bars.length > 1 && isPartial(bars[0], tune) ? 1 : 0
    const groups: Bar[][] = []
    for (let i = lead; i < bars.length; i += size) groups.push(bars.slice(i, i + size))
    if (groups.length > 1 && groups.at(-1)!.length < size / 2) groups.splice(-2, 2, groups.slice(-2).flat())
    if (lead) groups[0].unshift(bars[0])
    return groups.map((g) => build(g, first)).filter((p) => p !== null)
  })
}

const isPartial = (b: Bar, t: ParsedTune) => b.length < t.barLength * 0.9

function build(bars: Bar[], first: Map<number, Note>): Phrase | null {
  const notes = bars.flatMap((b) => b.chars).map((c) => first.get(c)!).sort((a, b) => a.start - b.start)
  if (!notes.length) return null
  const t0 = notes[0].start
  const last = notes.at(-1)!
  const length = last.start + last.dur - t0
  const from = bars.findIndex((b) => b.chars.length)
  const to = bars.findLastIndex((b) => b.chars.length)
  const rest = bars.reduce((sum, b, i) => sum + (i <= from || i > to ? b.lead : 0) + (i === to ? b.tail : 0), 0)
  return { notes: notes.map((n) => ({ ...n, start: n.start - t0 })), length, loop: length + rest }
}

/** The phrase's notes played `times` over, in time, with no gap between rounds. */
export function looped(p: Phrase, times: number): Note[] {
  return Array.from({ length: times }, (_, k) => p.notes.map((n, i) => ({
    ...n,
    start: n.start + k * p.loop,
    slurred: n.slurred && (k === 0 || i > 0), // each round starts with a new bow
  }))).flat()
}
