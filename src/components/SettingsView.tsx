import { CHECKS, PASS, PRACTICE_ROUNDS, TIMING, TUNING, type Strictness } from '../lib/config'
import type { Settings } from '../lib/store'

const NAMES: Record<Strictness, string> = { relaxed: 'Relaxed', standard: 'Standard', strict: 'Strict' }

export function SettingsView({ settings, setSettings }: { settings: Settings; setSettings: (p: Partial<Settings>) => void }) {
  return (
    <main className="page">
      <h1>Settings</h1>
      <fieldset>
        <legend>How close each note must be</legend>
        <Tolerance label="Tuning" value={settings.tuning} range={TUNING} text={`${settings.tuning} cents`}
          hint="How far sharp or flat a note can be. 100 cents is the gap between one note and the next."
          onChange={(tuning) => setSettings({ tuning })} />
        <Tolerance label="Timing" value={settings.timing} range={TIMING} text={`${settings.timing}%`}
          hint="How far a note’s length can be from the tune’s, after allowing for your overall speed."
          onChange={(timing) => setSettings({ timing })} />
      </fieldset>
      <fieldset>
        <legend>How much of the phrase must be right</legend>
        {(Object.keys(PASS) as Strictness[]).map((k) => (
          <label key={k} className="choice">
            <input type="radio" name="strictness" checked={settings.strictness === k} onChange={() => setSettings({ strictness: k })} />
            <span>{NAMES[k]}: {PASS[k].notes * 100}% of notes, {PASS[k].rhythm * 100}% of timing</span>
          </label>
        ))}
        <p className="muted">Extra notes are ignored. Notes you leave out count as wrong.</p>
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
      <fieldset>
        <legend>After missing a phrase</legend>
        {CHECKS.choices.map((n) => (
          <label key={n} className="choice">
            <input type="radio" name="checks" checked={settings.checks === n} onChange={() => setSettings({ checks: n })} />
            <span>Play it right {n} {n === 1 ? 'time' : 'times'} to move on</span>
          </label>
        ))}
        <p className="muted">Right first time always moves on. After a first miss, the phrase loops {PRACTICE_ROUNDS} times for you to play along, unmarked.</p>
      </fieldset>
    </main>
  )
}

interface ToleranceProps {
  label: string
  value: number
  range: { min: number; max: number; step: number }
  text: string
  hint: string
  onChange: (v: number) => void
}

function Tolerance({ label, value, range, text, hint, onChange }: ToleranceProps) {
  return (
    <div className="tolerance">
      <label className="speed">
        <span>{label}</span>
        <input type="range" min={range.min} max={range.max} step={range.step} value={value} aria-valuetext={text}
          onChange={(e) => onChange(Number(e.target.value))} />
        <output>{text}</output>
      </label>
      <p className="muted">{hint} Further left is stricter.</p>
    </div>
  )
}
