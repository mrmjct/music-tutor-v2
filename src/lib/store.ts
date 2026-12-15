import { BUILT_IN, type Tune } from '../data/tunes'
import { CHECKS, TIMING, TUNING, type Strictness } from './config'

export interface Settings {
  strictness: Strictness
  tuning: number // cents
  timing: number // percent
  phraseBars: 1 | 2 | 4
  listenSpeed: number // percent
  learnSpeed: number
  checks: number // passes needed to move on after missing a phrase first time
}

export interface Progress {
  phrase: number // the one to resume at
  bars: number // phrase size it was counted in
  passed: number[]
  done: boolean // every phrase passed, at least once
}

const DEFAULTS: Settings = { strictness: 'standard', tuning: TUNING.start, timing: TIMING.start, phraseBars: 2, listenSpeed: 100, learnSpeed: 70, checks: CHECKS.start }

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`fiddle-${key}`)
    return raw ? JSON.parse(raw) as T : fallback
  } catch {
    return fallback
  }
}

/** False if the device refused, e.g. storage is full or blocked. */
function save(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(`fiddle-${key}`, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export const loadSettings = (): Settings => ({ ...DEFAULTS, ...load<Partial<Settings>>('settings', {}) })
export const saveSettings = (s: Settings) => save('settings', s)
export const saveTunes = (t: Tune[]) => save('tunes', t)

/** The starter tunes are copied in once; after that they are the user's to pin or delete. */
export function loadTunes(): Tune[] {
  const tunes = load<Tune[]>('tunes', [])
  if (load('seeded', false)) return tunes
  const seeded = [...tunes, ...BUILT_IN.filter((b) => !tunes.some((t) => t.id === b.id))]
  if (saveTunes(seeded)) save('seeded', true)
  return seeded
}

/** Pinned first, then by title; pinned tunes are by title among themselves. */
export const sortTunes = (ts: Tune[]) =>
  [...ts].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }))

const allProgress = () => load<Record<string, Progress>>('progress', {})
export const loadProgress = (id: string): Progress | undefined => allProgress()[id]
export const saveProgress = (id: string, p: Progress) => save('progress', { ...allProgress(), [id]: p })
