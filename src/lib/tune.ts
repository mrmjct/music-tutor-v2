import ABCJS from 'abcjs'

export interface Note {
  midi: number
  start: number // seconds, at full speed
  dur: number
  char: number // position in the ABC text; repeats share it
  slurred?: boolean // joined to the note before under one bow
}

export interface Bar {
  chars: number[] // start positions of the notes in the bar
  length: number // in whole notes, rests included
  lead: number // seconds of rest before the first note
  tail: number // seconds of rest after the last note; a bar of rest is all lead
  sectionStart: boolean
  opensRepeat: boolean // this bar begins with |:
}

export interface ParsedTune {
  title: string
  notes: Note[] // as played, repeats included
  bars: Bar[] // as written
  barLength: number // whole notes
}

// The parts of abcjs we use that its types leave loose.
interface AudioNote { cmd: string; pitch: number; start: number; duration: number; startChar?: number }
interface Pitch { startSlur?: unknown[]; endSlur?: unknown[] }
interface VoiceElement { el_type: string; type?: string; startChar: number; duration?: number; rest?: unknown; pitches?: Pitch[] }
interface ParsedAbc {
  metaText: { title?: string; tempo?: { bpm?: number; suppressBpm?: boolean } }
  lines: { staff?: { voices: VoiceElement[][] }[] }[]
  getBpm(): number
  getBeatLength(): number
  getMeterFraction(): { num: number; den: number }
  setUpAudio(o: object): { tracks: AudioNote[][] }
}

/**
 * Blank out ornaments so every written note sounds plainly, keeping the text the same
 * length so positions still line up with the notation.
 */
export function plain(abc: string): string {
  const blank = (s: string) => ' '.repeat(s.length)
  return abc.split('\n').map((line) =>
    /^([A-Za-z+]:|%)/.test(line) ? line
      : line.replace(/"[^"]*"|\[[A-Za-z]:[^\]]*\]|\{[^}]*\}|![^!\s]+!|~|[TPM](?=[_^=]*[A-Ga-g])/g,
        (m) => (m[0] === '"' || m[0] === '[' ? m : blank(m)))).join('\n')
}

const SECTION_BAR = /repeat|thin_thin|thin_thick|thick_thin/

export function parseTune(abc: string): ParsedTune {
  const src = plain(abc)
  const obj = ABCJS.parseOnly(src)[0] as unknown as ParsedAbc | undefined
  if (!obj) return { title: '', notes: [], bars: [], barLength: 1 }

  const { num, den } = obj.getMeterFraction()
  const barLength = num / den
  let wholesPerSec = (obj.getBpm() * obj.getBeatLength()) / 60
  if (!/^Q:|\[Q:/m.test(src)) wholesPerSec = (den === 8 ? 100 * 0.375 : 160 * 0.25) / 60

  // The melody, taking the top note of any chord.
  const byStart = new Map<number, Note>()
  for (const e of obj.setUpAudio({ chordsOff: true }).tracks[0] ?? []) {
    if (e.cmd !== 'note' || e.startChar === undefined) continue
    const key = Math.round(e.start * 1e5)
    const prev = byStart.get(key)
    if (prev && prev.midi >= e.pitch) continue
    byStart.set(key, { midi: e.pitch, start: e.start / wholesPerSec, dur: e.duration / wholesPerSec, char: e.startChar })
  }
  const notes = [...byStart.values()].sort((a, b) => a.start - b.start)
  const sounded = new Set(notes.map((n) => n.char))

  const bars: Bar[] = []
  const slurred = new Set<number>()
  let slurs = 0 // open slurs
  let sectionStart = true
  let opensRepeat = false
  let bar: Bar = { chars: [], length: 0, lead: 0, tail: 0, sectionStart, opensRepeat }
  const close = () => {
    if (bar.length > 0) {
      bars.push({ ...bar, sectionStart, opensRepeat })
      sectionStart = opensRepeat = false
    }
    bar = { chars: [], length: 0, lead: 0, tail: 0, sectionStart: false, opensRepeat: false }
  }
  for (const line of obj.lines) {
    for (const el of line.staff?.[0]?.voices[0] ?? []) {
      if (el.el_type === 'bar') {
        close()
        if (SECTION_BAR.test(el.type ?? '')) sectionStart = true
        if (/left_repeat|dbl_repeat/.test(el.type ?? '')) opensRepeat = true
      } else if (el.el_type === 'note') {
        bar.length += el.duration ?? 0
        if (!el.rest) bar.tail = 0
        else bar[bar.chars.length ? 'tail' : 'lead'] += (el.duration ?? 0) / wholesPerSec
        if (sounded.has(el.startChar)) bar.chars.push(el.startChar)
        if (slurs > 0 && !el.rest) slurred.add(el.startChar)
        for (const p of el.pitches ?? []) slurs = Math.max(0, slurs + (p.startSlur?.length ?? 0) - (p.endSlur?.length ?? 0))
      }
    }
  }
  close()
  for (const n of notes) if (slurred.has(n.char)) n.slurred = true
  return { title: obj.metaText.title ?? '', notes, bars, barLength }
}

/** Split pasted text into separate tunes, adding the header line abcjs needs if it is missing. */
export function splitTunes(text: string): string[] {
  const t = text.replace(/\r\n?/g, '\n').trim()
  if (!t) return []
  if (!/^X:/m.test(t)) return [`X:1\n${t}`]
  return t.split(/^(?=X:)/m).map((s) => s.trim()).filter((s) => s.startsWith('X:'))
    .map((s) => s.replace(/\n\s*\n[\s\S]*$/, ''))
}

export type Checked = { ok: true; title: string; abc: string; count: number; low: boolean } | { ok: false; reason: string }

export function checkAbc(abc: string, lowest: number): Checked {
  if (!/^K:/m.test(abc)) return { ok: false, reason: 'There is no key line (such as “K:D”), so this does not look like ABC notation.' }
  try {
    const t = parseTune(abc)
    if (t.notes.length < 4) return { ok: false, reason: 'No tune was found after the key line.' }
    return { ok: true, title: t.title || 'Untitled tune', abc, count: t.notes.length, low: t.notes.some((n) => n.midi < lowest) }
  } catch {
    return { ok: false, reason: 'This ABC could not be read.' }
  }
}
