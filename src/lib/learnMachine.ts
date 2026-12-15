import { MAX_SILENT_ROUNDS, PRACTICE_ROUNDS } from './config'

// 'passed' moves on to the next phrase; 'checked' is a pass that still leaves more to make.
export type Status = 'idle' | 'playing' | 'listening' | 'passed' | 'checked' | 'missed' | 'paused' | 'complete'

export interface LearnState {
  status: Status
  phrase: number
  total: number
  passed: number[] // phrases played well enough so far
  silent: number // rounds in a row with nothing heard
  run: number // goes up on every step, so the same status twice still counts as new
  why: 'user' | 'silent' | 'error' | null
  tries: number // scored attempts at this phrase, not counting silent ones
  wins: number // how many of those passed
  practice: number // play-along rounds still to go, counting the one playing
}

const fresh = { tries: 0, wins: 0, practice: 0 }

export type LearnEvent =
  | { type: 'start' } | { type: 'played' }
  | { type: 'scored'; pass: boolean; silent: boolean; need: number } // need: passes to move on after a miss
  | { type: 'looped' } // one play-along round has run into the next
  | { type: 'waited' } | { type: 'pause'; why?: 'user' | 'error' } | { type: 'goto'; phrase: number } | { type: 'replay' }

export const initial = (total: number, phrase = 0, passed: number[] = []): LearnState =>
  ({ status: 'idle', phrase: phrase < total ? phrase : 0, total, passed, silent: 0, run: 0, why: null, ...fresh })

export function reduce(s: LearnState, e: LearnEvent): LearnState {
  const to = (patch: Partial<LearnState>): LearnState => ({ ...s, why: null, ...patch, run: s.run + 1 })
  const active = s.status === 'playing' || s.status === 'listening' || s.status === 'passed' || s.status === 'checked' || s.status === 'missed'
  switch (e.type) {
    case 'start':
      if (active) return s
      return to({ status: 'playing', silent: 0, ...(s.status === 'complete' && { phrase: 0, passed: [], ...fresh }) })
    case 'played':
      if (s.status !== 'playing') return s
      // After playing along, the phrase is heard once more before it is marked.
      return s.practice ? to({ status: 'playing', practice: 0 }) : to({ status: 'listening' })
    case 'scored': {
      if (s.status !== 'listening') return s
      if (e.pass) {
        const tries = s.tries + 1
        const wins = s.wins + 1
        // Right first time moves straight on; after a miss it takes `need` passes.
        if (tries === 1 || wins >= e.need) return to({ status: 'passed', silent: 0, tries, wins, passed: [...new Set([...s.passed, s.phrase])] })
        return to({ status: 'checked', silent: 0, tries, wins })
      }
      if (e.silent) {
        const silent = s.silent + 1
        return silent >= MAX_SILENT_ROUNDS ? to({ status: 'paused', silent: 0, why: 'silent' }) : to({ status: 'missed', silent })
      }
      // A first miss is followed by rounds of playing along before it is scored again.
      return to({ status: 'missed', silent: 0, tries: s.tries + 1, practice: s.tries === 0 ? PRACTICE_ROUNDS : 0 })
    }
    case 'looped': // the sound carries straight on, so this is not a new step
      return s.status === 'playing' && s.practice > 1 ? { ...s, practice: s.practice - 1 } : s
    case 'waited':
      if (s.status === 'missed' || s.status === 'checked') return to({ status: 'playing' })
      if (s.status === 'passed') return s.phrase + 1 < s.total ? to({ status: 'playing', phrase: s.phrase + 1, ...fresh }) : to({ status: 'complete' })
      return s
    case 'pause':
      return active ? to({ status: 'paused', why: e.why ?? 'user' }) : s
    case 'goto': {
      if (e.phrase < 0) return s
      if (e.phrase >= s.total) return to({ status: 'complete' })
      const still = !active // the microphone is off, so wait for Start
      return to({ status: still ? 'paused' : 'playing', phrase: e.phrase, silent: 0, ...fresh })
    }
    case 'replay':
      return active ? to({ status: 'playing', silent: 0 }) : s
  }
}
