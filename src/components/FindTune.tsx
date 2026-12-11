import { useRef, useState, type FormEvent } from 'react'
import { searchTunes, type FoundPage } from '../lib/session'

// Kept while the app is open, so coming back from a tune shows the same results.
let last: { q: string; found: FoundPage } | null = null

export function FindTune() {
  const [q, setQ] = useState(last?.q ?? '')
  const [shown, setShown] = useState(last)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const request = useRef(0)

  async function load(query: string, page: number) {
    const mine = ++request.current
    setBusy(true)
    setError('')
    try {
      const next = await searchTunes(query, page)
      if (mine !== request.current) return
      const earlier = page > 1 ? shown?.found.results ?? [] : []
      const seen = new Set(earlier.map((r) => r.id))
      last = { q: query, found: { ...next, results: [...earlier, ...next.results.filter((r) => !seen.has(r.id))] } }
      setShown(last)
    } catch (e) {
      if (mine !== request.current) return
      setError((e as Error).message)
    }
    setBusy(false)
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    if (q.trim()) void load(q.trim(), 1)
  }

  const found = shown?.found
  return (
    <main className="page">
      <h1>Find a tune</h1>
      <form className="search" role="search" onSubmit={submit}>
        <input type="search" aria-label="Tune name" placeholder="Tune name" value={q} maxLength={100} autoComplete="off"
          enterKeyHint="search" onChange={(e) => setQ(e.target.value)} />
        <button className="btn main" disabled={busy || !q.trim()}>Search</button>
      </form>
      <p role="status" className={error ? 'warn' : 'muted'}>
        {error || (busy ? 'Searching…'
          : !found || !shown ? 'Searches thesession.org, a library of traditional tunes.'
            : !found.results.length ? `No tunes found for “${shown.q}”. Try fewer words, or another spelling.`
              : `${found.total} ${found.total === 1 ? 'tune' : 'tunes'} for “${shown.q}”`)}
      </p>
      {found && found.results.length > 0 && (
        <ul className="tunes">
          {found.results.map((t) => (
            <li key={t.id}>
              <a className="result" href={`#/find/${t.id}`}>
                <strong>{t.name}</strong>
                <span>{[t.type, t.alias && t.alias !== t.name && `also “${t.alias}”`].filter(Boolean).join(', ')}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {found && shown && found.page < found.pages && (
        <button className="btn" disabled={busy} onClick={() => void load(shown.q, found.page + 1)}>More results</button>
      )}
    </main>
  )
}
