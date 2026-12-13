import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Tune } from './data/tunes'
import { loadSettings, loadTunes, saveSettings, saveTunes, type Settings } from './lib/store'
import { AddTune } from './components/AddTune'
import { FindTune } from './components/FindTune'
import { FoundTune } from './components/FoundTune'
import { LearnView } from './components/LearnView'
import { ListenView } from './components/ListenView'
import { SettingsView } from './components/SettingsView'
import { TuneList } from './components/TuneList'

const subscribe = (fn: () => void) => {
  addEventListener('hashchange', fn)
  return () => removeEventListener('hashchange', fn)
}

export default function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash)
  const [settings, set] = useState(loadSettings)
  const [mine, setMine] = useState(loadTunes)
  const [, view = '', id = ''] = hash.split('/')
  const tune = mine.find((t) => t.id === id)

  useEffect(() => {
    scrollTo(0, 0)
    document.title = tune ? `${tune.title} – Fiddle Tutor` : 'Fiddle Tutor'
  }, [hash, tune])

  const setSettings = (p: Partial<Settings>) => {
    const next = { ...settings, ...p }
    set(next)
    saveSettings(next)
  }
  const keep = (next: Tune[]) => {
    const ok = saveTunes(next)
    if (ok) setMine(next)
    return ok
  }

  const page = () => {
    if (tune && view === 'listen') return <ListenView key={id} {...{ tune, settings, setSettings }} />
    if (tune && view === 'learn') return <LearnView key={id} {...{ tune, settings, setSettings }} />
    if (view === 'find' && /^\d{1,9}$/.test(id)) return <FoundTune key={id} id={Number(id)} mine={mine} onAdd={(t) => keep([...mine, t])} />
    if (view === 'find') return <FindTune />
    if (view === 'settings') return <SettingsView {...{ settings, setSettings }} />
    if (view === 'add') return <AddTune onAdd={(ts) => keep([...mine, ...ts.map((t, i) => ({ ...t, id: `my-${Date.now()}-${i}` }))])} />
    return <TuneList mine={mine} settings={settings}
      onDelete={(d) => keep(mine.filter((t) => t.id !== d))}
      onPin={(p) => keep(mine.map((t) => (t.id === p ? { ...t, pinned: !t.pinned } : t)))} />
  }

  return (
    <>
      <header>
        <a href={view === 'find' && id ? '#/find' : '#/'} className="brand">{view === 'find' && id ? '‹ Search' : view ? '‹ Tunes' : 'Fiddle Tutor'}</a>
        {tune && <h1>{tune.title}</h1>}
        {view !== 'settings' && <a href="#/settings">Settings</a>}
      </header>
      {page()}
    </>
  )
}
