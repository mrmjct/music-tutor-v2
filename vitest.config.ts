import { defineConfig } from 'vitest/config'

export default defineConfig({ test: { testTimeout: 60_000 } }) // the audio tests analyse minutes of sound
