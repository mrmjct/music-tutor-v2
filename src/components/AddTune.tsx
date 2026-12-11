import { useMemo, useState } from 'react'
import { FIDDLE_LOW } from '../lib/config'
import { checkAbc, splitTunes } from '../lib/tune'

/** `onAdd` returns false if the tunes could not be saved. */
export function AddTune({ onAdd }: { onAdd: (tunes: { title: string; abc: string }[]) => boolean }) {
  const [text, setText] = useState('')
  const [failed, setFailed] = useState(false)
  const checked = useMemo(() => splitTunes(text).map((t) => checkAbc(t, FIDDLE_LOW)), [text])
  const good = checked.filter((c) => c.ok)
  const bad = checked.filter((c) => !c.ok)

  return (
    <main className="page">
      <h1>Add a tune</h1>
      <p>Paste a tune in ABC notation. You can find thousands at <a href="https://thesession.org/tunes" target="_blank" rel="noreferrer">thesession.org</a>: open a tune and choose “ABC”.</p>
      <label className="field">
        <span>ABC notation</span>
        <textarea rows={12} value={text} spellCheck={false} autoCapitalize="off" autoCorrect="off"
          placeholder={'X:1\nT:My tune\nM:4/4\nL:1/8\nK:D\n|:d2 fd adfd|…'} onChange={(e) => setText(e.target.value)} />
      </label>
      <div role="status">
        {good.map((c, i) => (
          <p key={i}><strong>{c.title}</strong>: {c.count} notes.{c.low && ' Some notes are too low for a fiddle.'}</p>
        ))}
        {bad.map((c, i) => <p key={i} className="warn">{c.reason}</p>)}
        {failed && <p className="warn">This device would not save the tune. Its storage may be full or blocked.</p>}
      </div>
      <div className="row">
        <button className="btn main" disabled={!good.length}
          onClick={() => {
            if (onAdd(good.map(({ title, abc }) => ({ title, abc })))) location.hash = '#/'
            else setFailed(true)
          }}>
          {good.length > 1 ? `Save ${good.length} tunes` : 'Save tune'}
        </button>
        <a className="btn" href="#/">Cancel</a>
      </div>
    </main>
  )
}
