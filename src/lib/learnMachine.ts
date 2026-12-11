import { MAX_SILENT_ROUNDS } from './config'

export type Status = 'idle' | 'playing' | 'listening' | 'passed' | 'missed' | 'paused' | 'complete'

export interface LearnState {
  status: Status
  phrase: number
  total: number
  passed: number[] // phrases played well enough so far
  silent: number // rounds in a row with nothing heard
  run: number // goes up on every step, so the same status twice still counts as new
  why: 'user' | 'silent' | 'error' | null
}

export type LearnEvent =
  | { type: 'start' } | { type: 'played' } | { type: 'scored'; pass: boolean; silent: boolean }
  | { type: 'waited' } | { type: 'pause'; why?: 'user' | 'error' } | { type: 'goto'; phrase: number } | { type: 'replay' }

export const initial = (total: number, phrase = 0, passed: number[] = []): LearnState =>
  ({ status: 'idle', phrase: phrase < total ? phrase : 0, total, passed, silent: 0, run: 0, why: null })

export function reduce(s: LearnState, e: LearnEvent): LearnState {
  const to = (patch: Partial<LearnState>): LearnState => ({ ...s, why: null, ...patch, run: s.run + 1 })
  const active = s.status === 'playing' || s.status === 'listening' || s.status === 'passed' || s.status === 'missed'
  switch (e.type) {
    case 'start':
      if (active) return s
      return to({ status: 'playing', silent: 0, ...(s.status === 'complete' && { phrase: 0, passed: [] }) })
    case 'played':
      return s.status === 'playing' ? to({ status: 'listening' }) : s
    case 'scored': {
      if (s.status !== 'listening') return s
      if (e.pass) return to({ status: 'passed', silent: 0, passed: [...new Set([...s.passed, s.phrase])] })
      const silent = e.silent ? s.silent + 1 : 0
      return silent >= MAX_SILENT_ROUNDS ? to({ status: 'paused', silent: 0, why: 'silent' }) : to({ status: 'missed', silent })
    }
    case 'waited':
      if (s.status === 'missed') return to({ status: 'playing' })
      if (s.status === 'passed') return s.phrase + 1 < s.total ? to({ status: 'playing', phrase: s.phrase + 1 }) : to({ status: 'complete' })
      return s
    case 'pause':
      return active ? to({ status: 'paused', why: e.why ?? 'user' }) : s
    case 'goto': {
      if (e.phrase < 0) return s
      if (e.phrase >= s.total) return to({ status: 'complete' })
      const still = !active // the microphone is off, so wait for Start
      return to({ status: still ? 'paused' : 'playing', phrase: e.phrase, silent: 0 })
    }
    case 'replay':
      return active ? to({ status: 'playing', silent: 0 }) : s
  }
}
