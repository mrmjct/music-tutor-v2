import { useState } from 'react'
import type { Tune } from '../data/tunes'
import { loadProgress, sortTunes, type Settings } from '../lib/store'
import { PinIcon, TrashIcon } from './ui'

interface Props { mine: Tune[]; settings: Settings; onDelete: (id: string) => void; onPin: (id: string) => void }

export function TuneList({ mine, settings, onDelete, onPin }: Props) {
  const [asking, setAsking] = useState('')

  const row = (t: Tune) => {
    const p = loadProgress(t.id)
    const note = p?.done ? 'Learned' : p && p.bars === settings.phraseBars && p.phrase > 0 ? `At phrase ${p.phrase + 1}` : ''
    return (
      <li key={t.id}>
        <div className="name"><h3>{t.title}</h3>{note && <span>{note}</span>}</div>
        <div className="row">
          {asking === t.id
            ? <>
                <button className="btn danger" onClick={() => onDelete(t.id)}>Delete for good</button>
                <button className="btn" onClick={() => setAsking('')}>Keep</button>
              </>
            : <>
                <button className="btn quiet icon" aria-label={`Pin ${t.title}`} title={t.pinned ? 'Unpin' : 'Pin'}
                  aria-pressed={!!t.pinned} onClick={() => onPin(t.id)}><PinIcon filled={t.pinned} /></button>
                <button className="btn quiet icon" aria-label={`Delete ${t.title}`} title="Delete"
                  onClick={() => setAsking(t.id)}><TrashIcon /></button>
              </>}
          <a className="btn" href={`#/listen/${t.id}`} aria-label={`Listen to ${t.title}`}>Listen</a>
          <a className="btn main" href={`#/learn/${t.id}`} aria-label={`Learn ${t.title}`}>Learn</a>
        </div>
      </li>
    )
  }

  return (
    <main className="page">
      <h1>Tunes</h1>
      {mine.length ? <ul className="tunes">{sortTunes(mine).map(row)}</ul> : <p className="muted">Find a tune on The Session, or paste one in ABC notation.</p>}
      <div className="row">
        <a className="btn main" href="#/find">Find a tune</a>
        <a className="btn" href="#/add">Paste ABC</a>
      </div>
    </main>
  )
}
