// Passes microphone samples to the page in blocks of 512.
class Capture extends AudioWorkletProcessor {
  constructor() {
    super()
    this.block = new Float32Array(512)
    this.n = 0
  }
  process([input]) {
    const ch = input[0]
    if (ch) {
      for (let i = 0; i < ch.length; i++) {
        this.block[this.n++] = ch[i]
        if (this.n === 512) {
          this.port.postMessage(this.block, [this.block.buffer])
          this.block = new Float32Array(512)
          this.n = 0
        }
      }
    }
    return true
  }
}
registerProcessor('capture', Capture)
