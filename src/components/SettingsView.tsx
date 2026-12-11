import { PASS, type Strictness } from '../lib/config'
import type { Settings } from '../lib/store'

const NAMES: Record<Strictness, string> = { relaxed: 'Relaxed', standard: 'Standard', strict: 'Strict' }

export function SettingsView({ settings, setSettings }: { settings: Settings; setSettings: (p: Partial<Settings>) => void }) {
  return (
    <main className="page">
      <h1>Settings</h1>
      <fieldset>
        <legend>How close is close enough</legend>
        {(Object.keys(PASS) as Strictness[]).map((k) => (
          <label key={k} className="choice">
            <input type="radio" name="strictness" checked={settings.strictness === k} onChange={() => setSettings({ strictness: k })} />
            <span>{NAMES[k]}: {PASS[k].notes * 100}% of notes, {PASS[k].rhythm * 100}% of rhythm</span>
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Phrase length</legend>
        {([1, 2, 4] as const).map((n) => (
          <label key={n} className="choice">
            <input type="radio" name="bars" checked={settings.phraseBars === n} onChange={() => setSettings({ phraseBars: n })} />
            <span>{n} {n === 1 ? 'bar' : 'bars'}</span>
          </label>
        ))}
        <p className="muted">Changing this starts unfinished tunes from the beginning.</p>
      </fieldset>
    </main>
  )
}
