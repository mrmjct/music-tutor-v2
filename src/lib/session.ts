// Tunes from thesession.org, a small community site: fetch only when asked, and never twice.
import { parseTune } from './tune'

const SITE = 'https://thesession.org'
const TIMEOUT_MS = 10_000

export interface Found { id: number; name: string; alias: string; type: string }
export interface FoundPage { results: Found[]; page: number; pages: number; total: number }
export interface Setting { id: number; key: string; abc: string; by: string }
export interface SessionTune { id: number; name: string; type: string; settings: Setting[] }

/** Its message is fit to show to people. */
export class SessionError extends Error {}

export const tuneUrl = (tuneId: number, settingId: number) => `${SITE}/tunes/${tuneId}#setting${settingId}`
export const savedId = (settingId: number) => `session-${settingId}`

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '’', nbsp: ' ' }
export const decode = (s: string) => s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (all, dec, hex, name) => {
  const code = dec ? Number(dec) : hex ? parseInt(hex, 16) : 0
  if (code) return code <= 0x10ffff ? String.fromCodePoint(code) : all
  return ENTITIES[name?.toLowerCase()] ?? all
})

type Json = Record<string, unknown>
const isObject = (x: unknown): x is Json => typeof x === 'object' && x !== null
const isId = (x: unknown): x is number => Number.isSafeInteger(x) && (x as number) > 0
const text = (x: unknown) => (typeof x === 'string' ? decode(x).replace(/\s+/g, ' ').trim() : '')
const list = (x: unknown) => (Array.isArray(x) ? x.filter(isObject) : [])

async function request(path: string): Promise<Json> {
  let data: unknown
  try {
    const res = await fetch(SITE + path, { signal: AbortSignal.timeout(TIMEOUT_MS), credentials: 'omit', referrerPolicy: 'no-referrer' })
    if (res.status === 404) throw new SessionError('The Session has no such tune.')
    if (!res.ok) throw new SessionError('The Session is having trouble. Try again in a little while.')
    data = await res.json()
  } catch (e) {
    if (e instanceof SessionError) throw e
    if (!navigator.onLine) throw new SessionError('You are offline. Finding tunes needs a connection; your saved tunes still work.', { cause: e })
    throw new SessionError('The Session did not answer. Check your connection, then try again.', { cause: e })
  }
  if (!isObject(data)) throw new SessionError('The Session sent something unexpected.')
  return data
}

const cache = new Map<string, Promise<unknown>>()
function once<T>(path: string, read: (j: Json) => T): Promise<T> {
  let p = cache.get(path) as Promise<T> | undefined
  if (!p) {
    p = request(path).then(read)
    cache.set(path, p)
    p.catch(() => cache.delete(path)) // so it can be tried again
  }
  return p
}

export function searchTunes(q: string, page = 1): Promise<FoundPage> {
  const params = new URLSearchParams({ q: q.trim().toLowerCase(), format: 'json', page: String(page) })
  return once(`/tunes/search?${params}`, (j) => {
    if (!Array.isArray(j.tunes)) throw new SessionError('The Session sent something unexpected.')
    const results = list(j.tunes).filter((t) => isId(t.id) && text(t.name))
      .map((t) => ({ id: t.id as number, name: text(t.name), alias: text(t.alias), type: text(t.type) }))
    return { results, page, pages: isId(j.pages) ? j.pages : 1, total: isId(j.total) ? j.total : results.length }
  })
}

export function getTune(id: number): Promise<SessionTune> {
  return once(`/tunes/${id}?format=json`, (j) => {
    const settings = list(j.settings).filter((s) => isId(s.id) && typeof s.abc === 'string').map((s) => ({
      id: s.id as number, key: text(s.key), abc: s.abc as string, by: isObject(s.member) ? text(s.member.name) : '',
    }))
    if (!settings.length) throw new SessionError('The Session has no music for this tune.')
    return { id, name: text(j.name) || 'Untitled tune', type: text(j.type), settings }
  })
}

// The site gives a tune's type but not its meter or speed.
const TYPES: Record<string, [meter: string, speed: string]> = {
  reel: ['4/4', '1/2=88'], hornpipe: ['4/4', '1/2=72'], barndance: ['4/4', '1/2=80'],
  strathspey: ['4/4', '1/4=120'], march: ['4/4', '1/4=110'],
  jig: ['6/8', '3/8=100'], 'slip jig': ['9/8', '3/8=100'], slide: ['12/8', '3/8=120'],
  polka: ['2/4', '1/4=110'], waltz: ['3/4', '1/4=120'], mazurka: ['3/4', '1/4=130'], 'three-two': ['3/2', '1/2=100'],
}
const OTHER_METERS: [string, string][] = [['4/4', '1/4=120'], ['6/8', '3/8=100'], ['2/4', '1/4=110'], ['3/4', '1/4=120']]

const MODES: Record<string, string> = {
  major: '', ionian: '', minor: 'min', aeolian: 'min', dorian: 'dor', mixolydian: 'mix', lydian: 'lyd', phrygian: 'phr', locrian: 'loc',
}
export function shortKey(key: string): string {
  const m = /^([A-G][#b]?)\s*([a-z]*)/i.exec(key)
  if (!m) return 'D'
  return m[1][0].toUpperCase() + m[1].slice(1) + (MODES[m[2].toLowerCase()] ?? '')
}

// Real decorations, as opposed to "!" used as a line break.
const DECORATION = /!(?:[<>]\(|[<>]\)|[0-5+>^]|trill[()]?|\w*mordent|pralltriller|roll|turnx?|invertedturnx?|arpeggio|accent|emphasis|fermata|invertedfermata|tenuto|wedge|slide|snap|thumb|plus|open|upbow|downbow|breath|(?:short|medium|long)phrase|segno|coda|fine|D\.[CS]\.|dacapo|dacoda|p{1,4}|f{1,4}|m[pf]|sfz|(?:cresc|dim)endo[()]|staccato)!/g

function body(abc: string) {
  const kept: string[] = []
  const lines = decode(abc).replace(/\r\n?/g, '\n')
    .replace(DECORATION, (d) => `\u0001${d.slice(1, -1)}\u0001`).replace(/!/g, '\n').replaceAll('\u0001', '!').split('\n')
  const header: Record<string, string> = {}
  for (const raw of lines) {
    const line = raw.trim()
    const field = /^([A-Za-z]):(?![|:])\s*(.*)/.exec(line)
    if (!field) {
      if (line) kept.push(line)
    } else if ('MLKQ'.includes(field[1])) {
      if (kept.length) kept.push(line) // a change part-way through
      else header[field[1]] = field[2]
    }
  }
  return { header, music: kept.join('\n') }
}

/** A complete ABC tune from one setting. */
export function toAbc(tune: Pick<SessionTune, 'name' | 'type'>, setting: Pick<Setting, 'key' | 'abc'>): string {
  const { header, music } = body(setting.abc)
  const type = tune.type.toLowerCase()
  const build = ([meter, speed]: [string, string]) => [
    'X:1', `T:${tune.name}`, ...(type ? [`R:${type}`] : []), `M:${header.M ?? meter}`, `L:${header.L ?? '1/8'}`,
    `Q:${header.Q ?? speed}`, `K:${header.K ?? shortKey(setting.key)}`, music,
  ].join('\n')

  const usual = TYPES[type] ?? OTHER_METERS[0]
  if (header.M) return build(OTHER_METERS.find(([m]) => m === header.M) ?? usual)
  let bars: number[]
  try {
    bars = parseTune(build(usual)).bars.map((b) => b.length)
  } catch {
    return build(usual)
  }
  const fit = ([m]: [string, string]) => {
    const [num, den] = m.split('/').map(Number)
    return bars.filter((b) => Math.abs(b - num / den) < 1e-6).length / bars.length
  }
  if (!bars.length || fit(usual) >= 0.5) return build(usual)
  return build(OTHER_METERS.find((o) => fit(o) >= 0.5) ?? usual)
}
