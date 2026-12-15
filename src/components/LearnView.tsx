import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import type { Tune } from '../data/tunes'
import { audio } from '../audio/context'
import { MicError, openMic, type Mic } from '../audio/mic'
import { playNotes } from '../audio/player'
import { ECHO_GUARD_MS, PASS, PASS_PAUSE_MS, PRACTICE_ROUNDS, RETRY_WAIT_MS } from '../lib/config'
import { initial, reduce } from '../lib/learnMachine'
import { looped, makePhrases, type Phrase } from '../lib/phrases'
import { noteName } from '../lib/pitch'
import { score, type Result } from '../lib/score'
import { loadProgress, saveProgress, type Settings } from '../lib/store'
import { Attempt, PitchStream, transcribe } from '../lib/transcribe'
import { parseTune } from '../lib/tune'
import { Score, type Marks } from './Score'
import { Speed, Tabs } from './ui'

interface Props { tune: Tune; settings: Settings; setSettings: (p: Partial<Settings>) => void }

function longestRest(p: Phrase) {
  return Math.max(0, ...p.notes.slice(1).map((n, i) => n.start - p.notes[i].start - p.notes[i].dur))
}

function resume(id: string, bars: number, total: number) {
  const p = loadProgress(id)
  return p?.bars === bars ? initial(total, p.phrase, p.passed) : initial(total)
}

export function LearnView({ tune, settings, setSettings }: Props) {
  const { phraseBars, strictness, checks } = settings
  const speed = settings.learnSpeed / 100
  const phrases = useMemo(() => makePhrases(parseTune(tune.abc), phraseBars), [tune, phraseBars])
  const [s, dispatch] = useReducer(reduce, null, () => resume(tune.id, phraseBars, phrases.length))
  const [result, setResult] = useState<Result | null>(null)
  const [nowChar, setNowChar] = useState<number>()
  const [heard, setHeard] = useState('')
  const [error, setError] = useState('')
  const [opening, setOpening] = useState(false)
  const ctx = useRef<AudioContext | null>(null)
  const mic = useRef<Mic | null>(null)
  const alive = useRef(true)

  const phrase = phrases[s.phrase]
  const active = s.status === 'playing' || s.status === 'listening' || s.status === 'passed' || s.status === 'checked' || s.status === 'missed'
  const round = PRACTICE_ROUNDS - s.practice + 1 // which play-along round this is

  async function start() {
    if (opening) return
    setOpening(true)
    setError('')
    setResult(null)
    try {
      ctx.current = await audio()
      const opened = await openMic(ctx.current, () => {
        setError('The microphone stopped. Press Continue to try again.')
        dispatch({ type: 'pause', why: 'error' })
      })
      if (!alive.current) return opened.close()
      mic.current?.close()
      mic.current = opened
      dispatch({ type: 'start' })
    } catch (e) {
      setError(e instanceof MicError ? e.message : 'Sound could not be started. Try reloading the page.')
    } finally {
      setOpening(false)
    }
  }

  function move(to: number) {
    setResult(null)
    dispatch({ type: 'goto', phrase: to })
  }

  // Each step of the loop. `run` changes on every step, even a repeat of the same one.
  useEffect(() => {
    const c = ctx.current
    if (s.status === 'playing' && c) {
      const size = phrase.notes.length
      let round = 0
      const p = playNotes(c, s.practice ? looped(phrase, s.practice) : phrase.notes, {
        speed,
        onNote: (i) => {
          setNowChar(phrase.notes[i % size].char)
          for (; round < Math.floor(i / size); round++) dispatch({ type: 'looped' })
        },
        onEnd: () => dispatch({ type: 'played' }),
      })
      return () => {
        p.stop()
        setNowChar(undefined)
      }
    }
    if (s.status === 'listening' && c) {
      let off = () => {}
      // Let the last of our own sound die away first, allowing for slow (Bluetooth) speakers.
      const timer = setTimeout(() => {
        const stream = new PitchStream(c.sampleRate)
        const attempt = new Attempt(phrase.length / speed, longestRest(phrase) / speed)
        let shown = ''
        off = mic.current?.listen((samples) => {
          for (const f of stream.push(samples)) {
            const name = f.midi === null ? '' : noteName(f.midi)
            if (name && name !== shown) setHeard(shown = name)
            if (attempt.push(f)) {
              off()
              const silent = !attempt.started
              const r = score(phrase.notes, transcribe(attempt.frames), settings)
              setResult({ ...r, silent })
              dispatch({ type: 'scored', pass: r.pass && !silent, silent, need: settings.checks })
              return
            }
          }
        }) ?? off
      }, ECHO_GUARD_MS + (c.outputLatency || 0) * 1000)
      return () => {
        clearTimeout(timer)
        off()
        setHeard('')
      }
    }
    if (s.status === 'passed' || s.status === 'checked' || s.status === 'missed') {
      const wait = s.status === 'missed' ? RETRY_WAIT_MS : PASS_PAUSE_MS
      const timer = setTimeout(() => {
        // Playing along is unscored, so it shows no marks from the miss before it.
        if (s.status === 'passed' || s.practice) setResult(null)
        dispatch({ type: 'waited' })
      }, wait)
      return () => clearTimeout(timer)
    }
    // Only a new step should restart this; settings apply from the next one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.run])

  // Let go of the microphone whenever the loop is not running.
  useEffect(() => {
    if (!active) {
      mic.current?.close()
      mic.current = null
      return
    }
    const hide = () => { if (document.hidden) dispatch({ type: 'pause' }) }
    document.addEventListener('visibilitychange', hide)
    let lock: WakeLockSentinel | undefined
    let over = false
    navigator.wakeLock?.request('screen').then((l) => {
      if (over) void l.release()
      else lock = l
    }).catch(() => {})
    return () => {
      over = true
      document.removeEventListener('visibilitychange', hide)
      void lock?.release()
    }
  }, [active])

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      mic.current?.close()
      mic.current = null
    }
  }, [])

  useEffect(() => {
    if (!s.run) return
    const over = s.status === 'complete'
    saveProgress(tune.id, {
      phrase: over ? 0 : s.phrase,
      passed: over ? [] : s.passed,
      bars: phraseBars,
      done: s.passed.length === s.total || !!loadProgress(tune.id)?.done,
    })
  }, [s, tune.id, phraseBars])

  const marks = useMemo<Marks>(() => {
    if (!phrase || s.status === 'complete') return []
    const m: Marks = phrase.notes.map((n, i) => ({
      char: n.char,
      mark: result && !result.silent && s.status !== 'listening' ? (result.correct[i] ? 'ok' : 'bad') : 'phrase',
    }))
    if (nowChar !== undefined) m.push({ char: nowChar, mark: 'now' })
    return m
  }, [phrase, result, nowChar, s.status])

  if (!phrases.length) return <main className="stage"><Tabs id={tune.id} at="learn" /><p>This tune has no notes to learn.</p></main>

  const pct = (x: number) => `${Math.round(x * 100)}%`
  const need = PASS[strictness]
  const [head, detail] = ((): [string, string] => {
    switch (s.status) {
      case 'idle': return s.phrase ? ['Welcome back', `You got as far as phrase ${s.phrase + 1}.`]
        : ['Learn it by phrases', 'Hear a phrase, then play it back. Headphones are not needed.']
      case 'playing':
        if (s.practice) return ['Play along', `Round ${round} of ${PRACTICE_ROUNDS}. Keep going with the music. This is not marked.`]
        return result && !result.silent ? ['Listen again', result.correct.includes(false) ? 'The notes to fix are marked in red.' : ''] : ['Listen', '']
      case 'listening':
        return ['Your turn', heard ? `Hearing ${heard}` : 'Play the phrase']
      case 'passed': return ['Good!', '']
      case 'checked': return ['Good!', `That’s ${s.wins} of ${checks}. Once more.`]
      case 'missed':
        if (!result || result.silent) return ['I didn’t hear anything', 'Here it is again.']
        if (s.practice) return ['Not quite', `Play along ${PRACTICE_ROUNDS} times without stopping, then try again.`]
        if (result.extra) return ['Too many notes', 'I heard more notes than the phrase has.']
        if (result.missing) return ['Too few notes', 'I heard fewer notes than the phrase has.']
        return ['Not quite', result.notes < need.notes
          ? `Notes ${pct(result.notes)}. You need ${pct(need.notes)}.`
          : `The notes are right, but the rhythm isn’t yet (${pct(result.rhythm)}; you need ${pct(need.rhythm)}).`]
      case 'paused': return ['Paused', s.why === 'silent' ? 'I haven’t heard you play for a while.' : '']
      case 'complete': if (s.passed.length < s.total) return ['End of the tune', `You played ${s.passed.length} of ${s.total} phrases. Tap a number to learn one you missed.`]
        return ['You’ve played the whole tune', 'Start again, perhaps a little faster.']
    }
  })()

  return (
    <main className="stage">
      <Tabs id={tune.id} at="learn" />
      <Score abc={tune.abc} marks={marks} focus={phrase.notes[0].char} />
      <div className={`dock is-${s.status}`}>
        <ol className="steps" aria-label={`Phrase ${s.phrase + 1} of ${s.total}`}>
          {phrases.map((_, i) => {
            const cls = [s.passed.includes(i) && 'done', i === s.phrase && s.status !== 'complete' && 'at'].filter(Boolean).join(' ')
            return <li key={i}><button className={cls} aria-label={`Go to phrase ${i + 1}`} onClick={() => move(i)}>{i + 1}</button></li>
          })}
        </ol>
        <div className="status" role="status">
          <strong>{head}</strong>
          <span>{error || detail}</span>
        </div>
        <div className="row">
          {active ? (
            <>
              <button className="btn main" onClick={() => dispatch({ type: 'pause' })}>Pause</button>
              <button className="btn" onClick={() => dispatch({ type: 'replay' })}>Hear again</button>
              <button className="btn" disabled={s.phrase === 0} onClick={() => move(s.phrase - 1)}>Back</button>
              <button className="btn" onClick={() => move(s.phrase + 1)}>Skip</button>
            </>
          ) : (
            <button className="btn main" disabled={opening} onClick={() => void start()}>
              {s.status === 'complete' ? 'Start again' : s.status === 'paused' || s.phrase || s.passed.length ? 'Continue' : 'Start'}
            </button>
          )}
        </div>
        {!active && <Speed value={settings.learnSpeed} onChange={(v) => setSettings({ learnSpeed: v })} />}
      </div>
    </main>
  )
}
