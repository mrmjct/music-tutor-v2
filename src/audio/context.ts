let ctx: AudioContext | null = null

type Session = { type: string }

export function setSession(type: 'playback' | 'play-and-record') {
  try {
    const s = (navigator as { audioSession?: Session }).audioSession
    if (s) s.type = type
  } catch { /* not supported here */ }
}

/** The one shared audio context. Call from a tap, or phones keep it silent. */
export async function audio(): Promise<AudioContext> {
  if (!ctx) {
    setSession('playback') // sound through the iPhone silent switch
    ctx = new AudioContext({ latencyHint: 'interactive' })
  }
  if (ctx.state !== 'running') {
    await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 800))])
  }
  return ctx
}
