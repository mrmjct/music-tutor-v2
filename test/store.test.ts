import { beforeEach, describe, expect, test } from 'vitest'
import { BUILT_IN } from '../src/data/tunes'
import { loadTunes, saveTunes, sortTunes } from '../src/lib/store'

const mem = new Map<string, string>()
globalThis.localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
  key: () => null,
  get length() { return mem.size },
} as Storage

const t = (title: string, pinned?: boolean) => ({ id: title, title, abc: '', pinned })

describe('tune list', () => {
  beforeEach(() => mem.clear())

  test('sorts pinned first, each group by title', () => {
    const out = sortTunes([t('delta'), t('Bravo', true), t('alpha'), t('charlie', true)])
    expect(out.map((x) => x.title)).toEqual(['Bravo', 'charlie', 'alpha', 'delta'])
  })

  test('a new user gets the starter tunes', () => {
    expect(loadTunes().map((x) => x.id)).toEqual(BUILT_IN.map((x) => x.id))
  })

  test('an existing user keeps their tunes and gets the starters once', () => {
    saveTunes([t('mine')])
    expect(loadTunes()).toHaveLength(BUILT_IN.length + 1)
    saveTunes([t('mine')]) // deleted every starter
    expect(loadTunes().map((x) => x.id)).toEqual(['mine'])
  })
})
