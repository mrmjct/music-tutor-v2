import { useEffect, useMemo, useRef, useState } from 'react'
import type { Tune } from '../data/tunes'
import { audio } from '../audio/context'
import { playNotes, type Playback } from '../audio/player'
import type { Settings } from '../lib/store'
import { parseTune } from '../lib/tune'
import { Score, type Marks } from './Score'
import { Speed, Tabs } from './ui'

interface Props { tune: Tune; settings: Settings; setSettings: (p: Partial<Settings>) => void }

export function ListenView({ tune, settings, setSettings }: Props) {
  const { notes } = useMemo(() => parseTune(tune.abc), [tune])
  const [state, setState] = useState<'stopped' | 'playing' | 'paused'>('stopped')
  const [char, setChar] = useState<number>()
  const playback = useRef<Playback | null>(null)
  const position = useRef(0)
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      playback.current?.stop()
    }
  }, [])

  async function play(speed = settings.listenSpeed) {
    setState('playing')
    const c = await audio()
    if (!alive.current) return
    playback.current?.stop()
    playback.current = playNotes(c, notes, {
      speed: speed / 100,
      from: position.current,
      onNote: (i) => setChar(notes[i].char),
      onEnd: stop,
    })
  }
  function pause() {
    position.current = playback.current?.stop() ?? 0
    playback.current = null
    setState('paused')
  }
  function stop() {
    playback.current?.stop()
    playback.current = null
    position.current = 0
    setChar(undefined)
    setState('stopped')
  }
  function changeSpeed(v: number) {
    setSettings({ listenSpeed: v })
    if (state === 'playing' && playback.current) {
      position.current = playback.current.stop()
      void play(v)
    }
  }

  const marks = useMemo<Marks>(() => (char === undefined ? [] : [{ char, mark: 'now' }]), [char])
  return (
    <main className="stage">
      <Tabs id={tune.id} at="listen" />
      <Score abc={tune.abc} marks={marks} focus={char} />
      <div className="dock">
        <div className="row">
          {state === 'playing'
            ? <button className="btn main" onClick={pause}>Pause</button>
            : <button className="btn main" onClick={() => void play()}>{state === 'paused' ? 'Continue' : 'Play tune'}</button>}
          {state !== 'stopped' && <button className="btn" onClick={stop}>Stop</button>}
        </div>
        <Speed value={settings.listenSpeed} onChange={changeSpeed} />
      </div>
    </main>
  )
}
