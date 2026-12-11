import { useState } from 'react'
import { BUILT_IN, type Tune } from '../data/tunes'
import { loadProgress, type Settings } from '../lib/store'

interface Props { mine: Tune[]; settings: Settings; onDelete: (id: string) => void }

export function TuneList({ mine, settings, onDelete }: Props) {
  const [asking, setAsking] = useState('')

  const row = (t: Tune, own: boolean) => {
    const p = loadProgress(t.id)
    const note = p?.done ? 'Learned' : p && p.bars === settings.phraseBars && p.phrase > 0 ? `At phrase ${p.phrase + 1}` : ''
    return (
      <li key={t.id}>
        <div className="name"><h3>{t.title}</h3>{note && <span>{note}</span>}</div>
        <div className="row">
          {own && (asking === t.id
            ? <>
                <button className="btn danger" onClick={() => onDelete(t.id)}>Delete for good</button>
                <button className="btn" onClick={() => setAsking('')}>Keep</button>
              </>
            : <button className="btn quiet" aria-label={`Delete ${t.title}`} onClick={() => setAsking(t.id)}>Delete</button>)}
          <a className="btn" href={`#/listen/${t.id}`} aria-label={`Listen to ${t.title}`}>Listen</a>
          <a className="btn main" href={`#/learn/${t.id}`} aria-label={`Learn ${t.title}`}>Learn</a>
        </div>
      </li>
    )
  }

  return (
    <main className="page">
      <h1>Tunes</h1>
      <ul className="tunes">{BUILT_IN.map((t) => row(t, false))}</ul>
      <h2>Your tunes</h2>
      {mine.length ? <ul className="tunes">{mine.map((t) => row(t, true))}</ul> : <p className="muted">Find a tune on The Session, or paste one in ABC notation.</p>}
      <div className="row">
        <a className="btn main" href="#/find">Find a tune</a>
        <a className="btn" href="#/add">Paste ABC</a>
      </div>
    </main>
  )
}
