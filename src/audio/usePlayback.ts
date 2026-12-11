import { useEffect, useRef, useState } from 'react'
import type { Note } from '../lib/tune'
import { audio } from './context'
import { playNotes, type Playback } from './player'

/** Plays a whole tune. `char` is the text position of the note sounding now. */
export function usePlayback(notes: Note[], speed: number) {
  const [state, setState] = useState<'stopped' | 'playing' | 'paused'>('stopped')
  const [char, setChar] = useState<number>()
  const playback = useRef<Playback | null>(null)
  const position = useRef(0)
  const wanted = useRef(false)

  useEffect(() => () => {
    wanted.current = false
    playback.current?.stop()
  }, [])

  async function play(at = speed) {
    wanted.current = true
    setState('playing')
    const c = await audio()
    if (!wanted.current) return
    playback.current?.stop()
    playback.current = playNotes(c, notes, {
      speed: at,
      from: position.current,
      onNote: (i) => setChar(notes[i].char),
      onEnd: stop,
    })
  }
  function pause() {
    wanted.current = false
    if (playback.current) position.current = playback.current.stop()
    playback.current = null
    setState('paused')
  }
  function stop() {
    wanted.current = false
    playback.current?.stop()
    playback.current = null
    position.current = 0
    setChar(undefined)
    setState('stopped')
  }
  /** Carry on from the same place at a new speed. */
  function changeSpeed(to: number) {
    if (state !== 'playing' || !playback.current) return
    position.current = playback.current.stop()
    void play(to)
  }
  return { state, char, play: () => void play(), pause, stop, changeSpeed }
}
