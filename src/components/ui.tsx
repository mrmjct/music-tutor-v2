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

const icon = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2,
  strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

export function PinIcon({ filled }: { filled?: boolean }) {
  return (
    <svg {...icon}>
      <path d="M12 17v5" />
      <path fill={filled ? 'currentColor' : 'none'} d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
    </svg>
  )
}

export function TrashIcon() {
  return (
    <svg {...icon}>
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  )
}
