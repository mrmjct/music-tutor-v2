import { setSession } from './context'

export interface Mic {
  /** Receive samples until the returned function is called. */
  listen(fn: (samples: Float32Array) => void): () => void
  close(): void
}

export class MicError extends Error {}

const loaded = new WeakSet<BaseAudioContext>()

export async function openMic(c: AudioContext, onLost: () => void): Promise<Mic> {
  if (!navigator.mediaDevices?.getUserMedia) throw new MicError('The microphone only works on a secure (https) page.')
  setSession('play-and-record')
  let stream: MediaStream
  try {
    // Phone "voice" processing mangles music, so ask for it off.
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    })
  } catch (e) {
    setSession('playback')
    const name = (e as DOMException).name
    throw new MicError(
      name === 'NotAllowedError' ? 'Microphone access is off. Allow it in your browser’s settings for this site, then try again.'
        : name === 'NotFoundError' ? 'No microphone was found.'
          : 'The microphone could not be opened. Another app may be using it.', { cause: e })
  }
  try {
    if (!loaded.has(c)) {
      await c.audioWorklet.addModule(`${import.meta.env.BASE_URL}capture-worklet.js`)
      loaded.add(c)
    }
    const source = c.createMediaStreamSource(stream)
    const node = new AudioWorkletNode(c, 'capture')
    const mute = c.createGain()
    mute.gain.value = 0
    source.connect(node).connect(mute).connect(c.destination) // Safari only runs connected nodes
    let fn: ((s: Float32Array) => void) | null = null
    node.port.onmessage = (e: MessageEvent<Float32Array>) => fn?.(e.data)
    stream.getAudioTracks()[0].onended = onLost
    return {
      listen(f) {
        fn = f
        return () => { if (fn === f) fn = null }
      },
      close() {
        fn = null
        stream.getTracks().forEach((t) => t.stop())
        source.disconnect()
        node.disconnect()
        mute.disconnect()
        setSession('playback')
      },
    }
  } catch (e) {
    stream.getTracks().forEach((t) => t.stop())
    throw new MicError('The microphone could not be started in this browser.', { cause: e })
  }
}
