export type Strictness = 'relaxed' | 'standard' | 'strict'

/** Pass marks, as fractions. Both must be met to pass. Extra notes are ignored; missed ones count as wrong. */
export const PASS: Record<Strictness, { notes: number; rhythm: number }> = {
  relaxed: { notes: 0.7, rhythm: 0.6 },
  standard: { notes: 0.8, rhythm: 0.7 },
  strict: { notes: 0.9, rhythm: 0.8 },
}

export const TUNING = { min: 10, max: 50, step: 5, start: 40 } // cents sharp or flat
export const TIMING = { min: 10, max: 100, step: 10, start: 60 } // percent too long; too short is the same ratio
export const ORNAMENT_SEC = 0.09 // shorter notes are the first to be passed over when matching up what was played

export const END_SILENCE_SEC = 1.2
export const RING_RATIO = 0.04 // quieter than this against the attempt's peak is a ringing string
export const MIN_MAX_ATTEMPT_SEC = 8
export const NO_SOUND_SEC = 6
export const MAX_SILENT_ROUNDS = 3

export const PRACTICE_ROUNDS = 4 // after a first miss: the phrase loops this many times to play along with, unscored
export const CHECKS = { choices: [1, 2, 3, 4, 5], start: 3 } // passes needed to move on after that

export const ECHO_GUARD_MS = 250
export const PASS_PAUSE_MS = 600
export const RETRY_WAIT_MS = 1000

export const WINDOW = 2048
export const HOP = 512

export const FIDDLE_LOW = 55 // open G
export const FIDDLE_HIGH = 100
