import { useEffect, useMemo, useState } from 'react'
import { usePlayback } from '../audio/usePlayback'
import type { Tune } from '../data/tunes'
import { FIDDLE_LOW } from '../lib/config'
import { getTune, savedId, toAbc, tuneUrl, type SessionTune, type Setting } from '../lib/session'
import { checkAbc, parseTune } from '../lib/tune'
import { Score, type Marks } from './Score'

interface Props { id: number; mine: Tune[]; onAdd: (t: Tune) => boolean }

export function FoundTune({ id, mine, onAdd }: Props) {
  const [tune, setTune] = useState<SessionTune>()
  const [error, setError] = useState('')
  const [tries, setTries] = useState(0)
  const [at, setAt] = useState(0)

  useEffect(() => {
    let live = true
    getTune(id).then((t) => live && setTune(t), (e: Error) => live && setError(e.message))
    return () => { live = false }
  }, [id, tries])

  if (!tune) {
    return (
      <main className="page">
        <p role="status" className={error ? 'warn' : 'muted'}>{error || 'Fetching the tune…'}</p>
        {error && <button className="btn" onClick={() => { setError(''); setTries(tries + 1) }}>Try again</button>}
      </main>
    )
  }
  const total = tune.settings.length
  const setting = tune.settings[at]
  return (
    <main className="stage">
      <div className="found">
        <h1>{tune.name}</h1>
        <p className="muted">{[tune.type, setting.key, setting.by && `from ${setting.by}`].filter(Boolean).join(', ')}</p>
        {total > 1 && (
          <div className="row">
            <button className="btn" aria-label="Previous version" disabled={at === 0} onClick={() => setAt(at - 1)}>‹</button>
            <span role="status">Version {at + 1} of {total}</span>
            <button className="btn" aria-label="Next version" disabled={at === total - 1} onClick={() => setAt(at + 1)}>›</button>
          </div>
        )}
      </div>
      <Version key={setting.id} {...{ tune, setting, onAdd }} saved={mine.some((t) => t.id === savedId(setting.id))} />
    </main>
  )
}

interface VersionProps { tune: SessionTune; setting: Setting; saved: boolean; onAdd: (t: Tune) => boolean }

function Version({ tune, setting, saved, onAdd }: VersionProps) {
  const [failed, setFailed] = useState(false)
  const checked = useMemo(() => checkAbc(toAbc(tune, setting), FIDDLE_LOW), [tune, setting])
  const abc = checked.ok ? checked.abc : ''
  const notes = useMemo(() => (abc ? parseTune(abc).notes : []), [abc])
  const { state, char, play, stop } = usePlayback(notes, 1)
  const marks = useMemo<Marks>(() => (char === undefined ? [] : [{ char, mark: 'now' }]), [char])
  const id = savedId(setting.id)
  const source = tuneUrl(tune.id, setting.id)

  const problem = !checked.ok ? 'This version could not be read. Try another.'
    : failed ? 'This device would not save the tune. Its storage may be full or blocked.'
      : checked.low ? 'Some notes are too low for a fiddle.' : ''

  return (
    <>
      {abc ? <Score abc={abc} marks={marks} focus={char} /> : <div className="paper" />}
      <p className="credit"><a href={source} target="_blank" rel="noreferrer">This tune on The Session</a></p>
      <div className="dock">
        {problem && <p role="status" className="warn">{problem}</p>}
        <div className="row">
          {state === 'playing'
            ? <button className="btn" onClick={stop}>Stop</button>
            : <button className="btn" disabled={!abc} onClick={play}>Play</button>}
          {saved ? (
            <>
              <span role="status">Saved</span>
              <a className="btn" href={`#/listen/${id}`}>Listen</a>
              <a className="btn main" href={`#/learn/${id}`}>Learn</a>
            </>
          ) : (
            <button className="btn main" disabled={!abc} onClick={() => setFailed(!onAdd({ id, title: tune.name, abc, source }))}>Save tune</button>
          )}
        </div>
      </div>
    </>
  )
}
