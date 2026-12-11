import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { makePhrases } from '../src/lib/phrases'
import { checkAbc, parseTune } from '../src/lib/tune'
import { decode, getTune, searchTunes, shortKey, toAbc } from '../src/lib/session'

const make = (abc: string, type = 'reel', key = 'Dmajor') => toAbc({ name: 'Test', type }, { key, abc })
const head = (abc: string, f: string) => new RegExp(`^${f}:(.*)`, 'm').exec(abc)?.[1]
const midis = (abc: string) => parseTune(abc).notes.map((n) => n.midi)

describe('building ABC', () => {
  test('"!" line breaks keep every note', () => {
    expect(midis(make('d4 e4|! f4 g4|!a4 b4|!d4 e4|'))).toEqual([74, 76, 78, 79, 81, 83, 74, 76])
    expect(make('d8|!e8!f8|')).toMatch(/d8\|\ne8\nf8\|$/)
  })
  test('real decorations survive', () => expect(make('!trill!d8|!fermata!e8|! f8|')).toMatch(/!trill!d8\|!fermata!e8\|\nf8\|$/))
  test('entities and line endings', () => {
    expect(decode('&lt;A&gt; &quot;D&quot; &#39;&#x26;&amp; &bogus;')).toBe('<A> "D" \'&& &bogus;')
    expect(make('A&gt;B c4 d2|\r\n\r\ne8|')).toMatch(/A>B c4 d2\|\ne8\|$/)
  })
  test('embedded headers', () => {
    const abc = make('X: 9\nT: Other\nM:6/8\nK:G\ndef gab|\nK:A\nABc def|', 'reel')
    expect(head(abc, 'M')).toBe('6/8')
    expect(head(abc, 'K')).toBe('G')
    expect(head(abc, 'T')).toBe('Test')
    expect(abc).toMatch(/def gab\|\nK:A\nABc def\|$/)
    expect(abc.match(/^X:/gm)).toHaveLength(1)
  })
  test('a line starting with a note and a repeat is music', () => expect(make('|:d8|!A:|')).toMatch(/\nA:\|$/))
  test.each([['Edorian', 'Edor'], ['Amixolydian', 'Amix'], ['Dmajor', 'D'], ['Bminor', 'Bmin'], ['F#minor', 'F#min'], ['Bbmajor', 'Bb'],
    ['Gaeolian', 'Gmin'], ['Cionian', 'C'], ['Flydian', 'Flyd'], ['Ephrygian', 'Ephr'], ['Blocrian', 'Bloc'], ['', 'D']])('key %s', (a, b) => expect(shortKey(a)).toBe(b))
  test.each([['reel', '4/4', 'd8|e8|'], ['jig', '6/8', 'd6|e6|'], ['slip jig', '9/8', 'd9|e9|'], ['slide', '12/8', 'd12|e12|'],
    ['polka', '2/4', 'd4|e4|'], ['waltz', '3/4', 'd6|e6|'], ['three-two', '3/2', 'd12|e12|'], ['mystery', '4/4', 'd8|e8|']])('%s is in %s', (type, m, abc) => {
    expect(head(make(abc, type), 'M')).toBe(m)
  })
  test('a 6/8 march is recognised', () => {
    expect(head(make('def gab|agf edc|d3 d3|', 'march'), 'M')).toBe('6/8')
    expect(head(make('d2 d2 e2 e2|d4 e4|', 'march'), 'M')).toBe('4/4')
  })
  test('a whole setting makes sensible phrases', () => {
    const abc = make('|:E2BE dEBE|E2BE AFDF|E2BE dEBE|BABc dAFD:|! d2fd c2ec|defg afge|d2fd c2ec|BABc dAFA|! d2fd c2ec|defg afge|afge fded|BABc dAFD|', 'reel', 'Edorian')
    expect(checkAbc(abc, 55)).toMatchObject({ ok: true, title: 'Test' })
    expect(makePhrases(parseTune(abc), 2)).toHaveLength(6)
  })
  test('nonsense never throws', () => {
    for (const x of ['', '!!!', '<script>alert(1)</script>', '\u0001']) expect(() => checkAbc(make(x), 55)).not.toThrow()
  })
})

describe('fetching', () => {
  const fetcher = vi.fn()
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
  beforeEach(() => {
    vi.stubGlobal('fetch', fetcher.mockReset())
    vi.stubGlobal('navigator', { onLine: true })
  })
  afterEach(() => vi.unstubAllGlobals())

  test('search reads results, skips broken ones, and asks only once', async () => {
    fetcher.mockImplementation(async () => reply({ pages: 6, total: 51, tunes: [{ id: 27, name: 'Drowsy &amp; Maggie', alias: 'Drowsey', type: 'reel' }, { id: 'x', name: 'bad' }, null] }))
    const a = await searchTunes('Drowsy Maggie')
    expect(a).toEqual({ results: [{ id: 27, name: 'Drowsy & Maggie', alias: 'Drowsey', type: 'reel' }], page: 1, pages: 6, total: 51 })
    await searchTunes(' drowsy maggie ')
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(fetcher.mock.calls[0][0]).toBe('https://thesession.org/tunes/search?q=drowsy+maggie&format=json&page=1')
  })
  test('no results', async () => {
    fetcher.mockResolvedValue(reply({ q: 'zz', page: 1, tunes: [] }))
    expect(await searchTunes('zz')).toMatchObject({ results: [], total: 0, pages: 1 })
  })
  test('a tune', async () => {
    fetcher.mockResolvedValue(reply({ name: 'T', type: 'jig', settings: [{ id: 5, key: 'Dmajor', abc: 'def|', member: { name: 'Jo' } }, { id: 6 }] }))
    expect(await getTune(5)).toEqual({ id: 5, name: 'T', type: 'jig', settings: [{ id: 5, key: 'Dmajor', abc: 'def|', by: 'Jo' }] })
  })
  test.each([
    ['404', () => reply({}, 404), /no such tune/],
    ['500', () => reply({}, 500), /trouble/],
    ['no settings', () => reply({ name: 'T' }), /no music/],
    ['not an object', () => reply(null), /unexpected/],
    ['not JSON', () => new Response('<html>'), /did not answer/],
  ])('%s gives a plain message', async (_, res, message) => {
    fetcher.mockImplementation(async () => res())
    await expect(getTune(100)).rejects.toThrow(message)
  })
  test('offline, timeout, then success: failures are not remembered', async () => {
    fetcher.mockRejectedValueOnce(new DOMException('late', 'TimeoutError'))
    await expect(getTune(200)).rejects.toThrow(/did not answer/)
    vi.stubGlobal('navigator', { onLine: false })
    fetcher.mockRejectedValueOnce(new TypeError('failed'))
    await expect(getTune(200)).rejects.toThrow(/offline/)
    fetcher.mockResolvedValueOnce(reply({ name: 'T', settings: [{ id: 1, abc: 'd' }] }))
    expect((await getTune(200)).name).toBe('T')
  })
})
