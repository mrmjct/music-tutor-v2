import type { Tune } from '../data/tunes'
import { TIMING, TUNING, type Strictness } from './config'

export interface Settings {
  strictness: Strictness
  tuning: number // cents
  timing: number // percent
  phraseBars: 1 | 2 | 4
  listenSpeed: number // percent
  learnSpeed: number
}

export interface Progress {
  phrase: number // the one to resume at
  bars: number // phrase size it was counted in
  passed: number[]
  done: boolean // every phrase passed, at least once
}

const DEFAULTS: Settings = { strictness: 'standard', tuning: TUNING.start, timing: TIMING.start, phraseBars: 2, listenSpeed: 100, learnSpeed: 70 }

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
export const loadTunes = () => load<Tune[]>('tunes', [])
export const saveTunes = (t: Tune[]) => save('tunes', t)

const allProgress = () => load<Record<string, Progress>>('progress', {})
export const loadProgress = (id: string): Progress | undefined => allProgress()[id]
export const saveProgress = (id: string, p: Progress) => save('progress', { ...allProgress(), [id]: p })
