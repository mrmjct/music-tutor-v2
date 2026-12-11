export function Speed({ value, onChange, disabled }: { value: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <label className="speed">
      <span>Speed</span>
      <input type="range" min={50} max={100} step={5} value={value} disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))} />
      <output>{value}%</output>
    </label>
  )
}

export function Tabs({ id, at }: { id: string; at: 'listen' | 'learn' }) {
  return (
    <nav className="tabs" aria-label="Mode">
      <a href={`#/listen/${id}`} aria-current={at === 'listen' ? 'page' : undefined}>Listen</a>
      <a href={`#/learn/${id}`} aria-current={at === 'learn' ? 'page' : undefined}>Learn</a>
    </nav>
  )
}
