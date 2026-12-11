import { useMemo } from 'react'
import type { Tune } from '../data/tunes'
import { usePlayback } from '../audio/usePlayback'
import type { Settings } from '../lib/store'
import { parseTune } from '../lib/tune'
import { Score, type Marks } from './Score'
import { Speed, Tabs } from './ui'

interface Props { tune: Tune; settings: Settings; setSettings: (p: Partial<Settings>) => void }

export function ListenView({ tune, settings, setSettings }: Props) {
  const { notes } = useMemo(() => parseTune(tune.abc), [tune])
  const { state, char, play, pause, stop, changeSpeed } = usePlayback(notes, settings.listenSpeed / 100)
  const marks = useMemo<Marks>(() => (char === undefined ? [] : [{ char, mark: 'now' }]), [char])

  return (
    <main className="stage">
      <Tabs id={tune.id} at="listen" />
      <Score abc={tune.abc} marks={marks} focus={char} />
      {tune.source && <p className="credit"><a href={tune.source} target="_blank" rel="noreferrer">This tune on The Session</a></p>}
      <div className="dock">
        <div className="row">
          {state === 'playing'
            ? <button className="btn main" onClick={pause}>Pause</button>
            : <button className="btn main" onClick={play}>{state === 'paused' ? 'Continue' : 'Play tune'}</button>}
          {state !== 'stopped' && <button className="btn" onClick={stop}>Stop</button>}
        </div>
        <Speed value={settings.listenSpeed} onChange={(v) => {
          setSettings({ listenSpeed: v })
          changeSpeed(v / 100)
        }} />
      </div>
    </main>
  )
}
