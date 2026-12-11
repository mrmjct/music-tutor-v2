import { describe, expect, test } from 'vitest'
import { BUILT_IN } from '../src/data/tunes'
import { makePhrases, type Phrase } from '../src/lib/phrases'
import { score } from '../src/lib/score'
import { Attempt, PitchStream, transcribe } from '../src/lib/transcribe'
import { parseTune } from '../src/lib/tune'
import { fiddle } from './synth'

/** The whole chain the microphone feeds. */
function perform(phrase: Phrase, notes: Phrase['notes'], sr: number, pace: number) {
  const audio = fiddle(notes, sr, { pace })
  const stream = new PitchStream(sr)
  const attempt = new Attempt(phrase.length * pace)
  let ended = false
  for (let i = 0; i < audio.length && !ended; i += 512) for (const f of stream.push(audio.subarray(i, i + 512))) ended ||= attempt.push(f)
  return { ended, result: score(phrase.notes, transcribe(attempt.frames), 'standard') }
}

describe.each(BUILT_IN.map((t) => [t.title, t] as const))('%s', (_, tune) => {
  const phrases = makePhrases(parseTune(tune.abc), 2)
  for (const [sr, pace] of [[44100, 1 / 0.7], [48000, 1], [48000, 2]]) {
    test(`played right at ${sr} Hz, pace ×${pace.toFixed(1)}, passes`, () => {
      phrases.forEach((p, i) => {
        const { ended, result } = perform(p, p.notes, sr, pace)
        expect(ended, `phrase ${i + 1} ends by itself`).toBe(true)
        expect(result, `phrase ${i + 1}`).toMatchObject({ pass: true })
      })
    })
  }
  test('a third of the notes wrong fails', () => {
    phrases.forEach((p, i) => {
      const wrong = p.notes.map((n, k) => (k % 3 === 1 ? { ...n, midi: n.midi + 1 } : n))
      expect(perform(p, wrong, 44100, 1 / 0.7).result.pass, `phrase ${i + 1}`).toBe(false)
    })
  })
})

test('silence and noise never count as playing', () => {
  for (const noise of [0, 0.02]) {
    const stream = new PitchStream(44100)
    const attempt = new Attempt(3)
    let end = 0
    for (let i = 0; i < 900 && !end; i++) {
      const s = Float32Array.from({ length: 512 }, () => noise * (Math.random() * 2 - 1))
      for (const f of stream.push(s)) if (attempt.push(f)) end = f.t
    }
    expect(attempt.started).toBe(false)
    expect(end).toBeGreaterThan(6)
    expect(transcribe(attempt.frames)).toEqual([])
  }
})
