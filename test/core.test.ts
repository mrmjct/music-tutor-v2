import { describe, expect, test } from 'vitest'
import { BUILT_IN } from '../src/data/tunes'
import { checkAbc, parseTune, splitTunes } from '../src/lib/tune'
import { looped, makePhrases } from '../src/lib/phrases'
import { initial, reduce, type LearnEvent, type LearnState } from '../src/lib/learnMachine'
import { score } from '../src/lib/score'
import { joins } from '../src/audio/violin'

const H = 'X:1\nT:t\nM:4/4\nL:1/8\nQ:1/4=120\nK:D\n'
const phrases = (body: string, size = 2) => makePhrases(parseTune(H + body), size)
const sizes = (body: string, size = 2) => phrases(body, size).map((p) => p.notes.length)

describe('tunes', () => {
  test('timing: Q:1/4=120 makes a quarter note half a second', () => {
    const t = parseTune(H + 'd2 e2 f2 g2|')
    expect(t.notes.map((n) => n.start)).toEqual([0, 0.5, 1, 1.5])
    expect(t.notes[0].midi).toBe(74)
  })
  test('jig timing', () => {
    expect(parseTune('X:1\nM:6/8\nL:1/8\nQ:3/8=60\nK:D\nded def|').notes[3].start).toBeCloseTo(1)
  })
  test('repeats sound twice but are written once', () => {
    const t = parseTune(H + '|:d4 e4:|')
    expect(t.notes).toHaveLength(4)
    expect(t.bars).toHaveLength(1)
  })
  test('ornaments and chord symbols add no notes', () => {
    expect(parseTune(H + '"D"~d2 {g}e2 !trill!f2 Tg2|').notes.map((n) => n.midi)).toEqual([74, 76, 78, 79])
  })
  test('double stops use the top note', () => {
    expect(parseTune(H + '[Ad]4 [df]4|').notes.map((n) => n.midi)).toEqual([74, 78])
  })
  test.each(BUILT_IN.map((t) => [t.title, t] as const))('%s is well formed', (_, t) => {
    const p = parseTune(t.abc)
    for (const b of p.bars) expect(b.length).toBeLessThanOrEqual(p.barLength + 1e-9)
    expect(p.notes.every((n) => n.midi >= 55)).toBe(true)
    const ph = makePhrases(p, 2)
    const written = new Set(p.notes.map((n) => n.char)).size
    expect(ph.reduce((s, x) => s + x.notes.length, 0)).toBe(written)
    expect(ph.length).toBe(8)
  })
  test('pasted text', () => {
    expect(splitTunes('X:1\nT:a\nK:D\ndefg\n\nX:2\nT:b\nK:G\ngabc')).toHaveLength(2)
    expect(splitTunes('T:a\nK:D\ndefg')[0]).toMatch(/^X:1/)
    expect(checkAbc('hello there', 55).ok).toBe(false)
    expect(checkAbc('X:1\nK:D', 55).ok).toBe(false)
    expect(checkAbc('X:1\nT:a\nK:D\ndefg|', 55)).toMatchObject({ ok: true, title: 'a', count: 4 })
  })
})

describe('bowing', () => {
  const slurs = (body: string) => parseTune(H + body).notes.map((n) => !!n.slurred)
  test('a note is slurred from the one before only inside a slur', () => {
    expect(slurs('(AB)c (3d(ef) (g2a)b|')).toEqual([false, true, false, false, false, true, false, true, false])
  })
  test('a slur in a repeat is slurred both times', () => {
    expect(slurs('|:(AB) cd:|')).toEqual([false, true, false, false, false, true, false, false])
  })
  test('joins: a rest makes a gap, otherwise a new bow or a slur', () => {
    expect(joins(parseTune(H + '(AB) c z d|').notes)).toEqual(['gap', 'slur', 'bow', 'gap'])
  })
})

describe('phrases', () => {
  test('two bars at a time', () => expect(sizes('d8|e8|f8|g8|')).toEqual([2, 2]))
  test('one or four', () => {
    expect(sizes('d8|e8|f8|g8|', 1)).toEqual([1, 1, 1, 1])
    expect(sizes('d8|e8|f8|g8|a8|', 4)).toEqual([5])
  })
  test('pickup joins the first phrase', () => expect(sizes('de|d8|e8|f8|g8|')).toEqual([4, 2]))
  test('pickup before a repeat sign', () => expect(sizes('de|:d8|e8|f8|g6:|')).toEqual([4, 2]))
  test('no phrase crosses a section', () => expect(sizes('|:d8|e8|f8:|\n|:g8|a8:|')).toEqual([2, 1, 2]))
  test('both endings are learned', () => {
    const p = phrases('|:d8|e8|f8|1 g8:|2 a8||')
    expect(p.map((x) => x.notes.map((n) => n.midi))).toEqual([[74, 76], [78, 79], [81]])
  })
  test('times start from zero in each phrase', () => {
    const p = phrases('d4 e4|e8|f4 g4|g8|')
    expect(p[1].notes.map((n) => n.start)).toEqual([0, 1, 2])
    expect(p[1].length).toBeCloseTo(4)
  })
})

const TOL = { strictness: 'standard' as const, tuning: 40, timing: 60 }

describe('scoring', () => {
  const [{ notes }] = phrases('d2 e2 f2 g2|a2 g2 f2 e2|')
  const heard = (f: (n: { midi: number; start: number; dur: number }, i: number) => object = () => ({})) =>
    notes.map((n, i) => ({ midi: n.midi, start: n.start, dur: n.dur * 0.9, ...f(n, i) }))
  const run = (h: ReturnType<typeof heard>) => score(notes, h, TOL)

  test('perfect', () => expect(run(heard())).toMatchObject({ pass: true, notes: 1, rhythm: 1 }))
  test('half speed', () => expect(run(heard((n) => ({ start: n.start * 2, dur: n.dur * 2 }))).pass).toBe(true))
  test('one wrong passes, and is marked', () => {
    const r = run(heard((n, i) => (i === 3 ? { midi: n.midi + 1 } : {})))
    expect(r.pass).toBe(true)
    expect(r.correct).toEqual([true, true, true, false, true, true, true, true])
  })
  test('two wrong fails', () => expect(run(heard((n, i) => (i % 4 === 1 ? { midi: n.midi + 1 } : {}))).pass).toBe(false))
  test('a missed note counts as one wrong, without spoiling the rest', () => {
    expect(run(heard().filter((_, i) => i !== 2))).toMatchObject({ pass: true, notes: 7 / 8 })
    expect(run(heard().filter((_, i) => i !== 2 && i !== 5))).toMatchObject({ pass: false, notes: 6 / 8 })
  })
  test('extra notes cost nothing, long or short', () => {
    const extra = (dur: number) => [...heard().slice(0, 2), { midi: 83, start: 0.9, dur }, ...heard().slice(2)]
    expect(run(extra(0.2))).toMatchObject({ pass: true, notes: 1 })
    expect(run(extra(0.05))).toMatchObject({ pass: true, notes: 1 })
  })
  test('a wrong note among repeats of one pitch is marked wrong', () => {
    const [p] = phrases('d2 d2 d2 d2|e2 e2 e2 e2|')
    const h = p.notes.map((n, i) => ({ midi: n.midi + (i % 3 === 1 ? 1 : 0), start: n.start, dur: n.dur * 0.9 }))
    const r = score(p.notes, h.map((n, i) => (i === 4 ? { ...n, midi: 80 } : n)), TOL)
    expect(r.pass).toBe(false)
    expect(r.correct[1]).toBe(false)
  })
  test('30 cents sharp passes, 50 fails', () => {
    expect(run(heard((n) => ({ midi: n.midi + 0.3 }))).pass).toBe(true)
    expect(run(heard((n) => ({ midi: n.midi + 0.5 }))).pass).toBe(false)
  })
  test('wrong rhythm fails', () => {
    const starts = [0, 0.2, 1.2, 1.4, 2.4, 2.6, 3.6, 3.8]
    expect(run(heard((_, i) => ({ start: starts[i], dur: 0.15 })))).toMatchObject({ pass: false, notes: 1 })
  })
  test('the tuning tolerance is adjustable', () => {
    const sharp = heard((n) => ({ midi: n.midi + 0.2 }))
    expect(score(notes, sharp, { ...TOL, tuning: 20 }).pass).toBe(true)
    expect(score(notes, sharp, { ...TOL, tuning: 15 }).pass).toBe(false)
  })
  test('the timing tolerance is adjustable', () => {
    const uneven = heard((n, i) => ({ start: n.start + (i % 2) * 0.1 })) // gaps of 0.6 and 0.4, so the worst ratio is 1.5
    expect(score(notes, uneven, { ...TOL, timing: 60 }).pass).toBe(true)
    expect(score(notes, uneven, { ...TOL, timing: 40 }).pass).toBe(false)
  })
  test('wrong order fails', () => expect(run(heard((_, i) => ({ midi: notes[(i + 3) % 8].midi }))).pass).toBe(false))
  test('silence', () => expect(run([])).toMatchObject({ pass: false, silent: true, notes: 0 }))
  test('repeated notes match one long note', () => {
    const [p] = phrases('d2 d2 d2 d2|e8|')
    expect(score(p.notes, [{ midi: 74, start: 0, dur: 2 }, { midi: 76, start: 2, dur: 2 }], { ...TOL, strictness: 'strict' }).pass).toBe(true)
  })
})

describe('looping a phrase', () => {
  test('rounds follow on with no gap', () => {
    const [p] = phrases('d2 e2 f2 g2|', 1)
    const l = looped(p, 4)
    expect(l).toHaveLength(16)
    for (let i = 1; i < l.length; i++) expect(l[i].start).toBeCloseTo(l[i - 1].start + l[i - 1].dur)
  })
  test('triplets add no gap', () => {
    const [p] = phrases('(3ded e2 f2 g2|', 1)
    expect(p.loop).toBeCloseTo(p.length)
  })
  test('written rests keep their time', () => {
    const [p] = phrases('z2 d2 e2 z2|', 1)
    expect(p.loop).toBeCloseTo(p.length * 2)
  })
})

describe('the learn loop', () => {
  const go = (s: LearnState, ...es: LearnEvent[]) => es.reduce(reduce, s)
  const need = 3
  const hit: LearnEvent[] = [{ type: 'played' }, { type: 'scored', pass: true, silent: false, need }]
  const miss: LearnEvent[] = [{ type: 'played' }, { type: 'scored', pass: false, silent: false, need }]
  const quiet: LearnEvent[] = [{ type: 'played' }, { type: 'scored', pass: false, silent: true, need }]
  const along: LearnEvent[] = [{ type: 'looped' }, { type: 'looped' }, { type: 'looped' }, { type: 'played' }]
  const start = go(initial(2), { type: 'start' })
  const waited: LearnEvent = { type: 'waited' }

  test('a first miss is followed by four unmarked rounds, then it takes three passes', () => {
    expect(go(start, ...miss)).toMatchObject({ status: 'missed', phrase: 0, practice: 4 })
    const checking = go(start, ...miss, waited, ...along)
    expect(checking).toMatchObject({ status: 'playing', phrase: 0, practice: 0 })
    expect(go(checking, ...hit)).toMatchObject({ status: 'checked', wins: 1, passed: [] })
    expect(go(checking, ...hit, waited, ...miss, waited)).toMatchObject({ status: 'playing', phrase: 0, practice: 0 }) // no more play-along
    expect(go(checking, ...hit, waited, ...miss, waited, ...hit, waited, ...hit)).toMatchObject({ status: 'passed', phrase: 0, passed: [0] })
    expect(go(checking, ...hit, waited, ...hit, waited, ...hit, waited)).toMatchObject({ status: 'playing', phrase: 1, tries: 0, wins: 0 })
  })
  test('the number of passes needed is set by the event', () => {
    const checking = go(start, ...miss, waited, ...along)
    expect(go(checking, { type: 'played' }, { type: 'scored', pass: true, silent: false, need: 1 }).status).toBe('passed')
  })
  test('silence is not a miss, so it does not start the play-along', () => {
    expect(go(start, ...quiet)).toMatchObject({ status: 'missed', practice: 0, tries: 0 })
    expect(go(start, ...quiet, waited, ...hit).status).toBe('passed')
  })
  test('the play-along runs on without a new step, and resumes where it was paused', () => {
    const playing = go(start, ...miss, waited)
    const second = go(playing, { type: 'looped' })
    expect(second).toEqual({ ...playing, practice: 3 }) // the same run, so the sound is not restarted
    expect(go(second, { type: 'pause' }, { type: 'start' })).toMatchObject({ status: 'playing', practice: 3 })
  })
  test('a pass moves on, and the last one completes', () => {
    const two = go(start, ...hit, waited)
    expect(two).toMatchObject({ status: 'playing', phrase: 1 })
    expect(go(two, ...hit, waited)).toMatchObject({ status: 'complete', passed: [0, 1] })
  })
  test('three silences pause; playing resets the count', () => {
    expect(go(start, ...quiet, waited, ...quiet, waited, ...quiet)).toMatchObject({ status: 'paused', why: 'silent', phrase: 0 })
    expect(go(start, ...miss, waited, ...along, ...quiet, waited, ...quiet, waited, ...miss, waited, ...quiet).status).toBe('missed')
  })
  test('pause ignores late events, and start resumes the same phrase', () => {
    const p = go(start, ...hit, waited, { type: 'pause' })
    expect(go(p, { type: 'played' })).toBe(p)
    expect(go(p, { type: 'start' })).toMatchObject({ status: 'playing', phrase: 1 })
  })
  test('moving around', () => {
    expect(go(start, { type: 'goto', phrase: 1 })).toMatchObject({ status: 'playing', phrase: 1 })
    expect(go(start, { type: 'goto', phrase: 2 })).toMatchObject({ status: 'complete', passed: [] })
    const done = go(start, ...hit, waited, ...hit, waited)
    expect(go(done, { type: 'goto', phrase: 1 }).status).toBe('paused')
    expect(go(done, { type: 'start' })).toMatchObject({ phrase: 0, passed: [] })
    expect(go(initial(2), { type: 'goto', phrase: 1 })).toMatchObject({ status: 'paused', phrase: 1 })
    expect(go(start, { type: 'replay' }).run).toBeGreaterThan(start.run)
  })
})
