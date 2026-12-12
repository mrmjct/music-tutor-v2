# Sample-based options for realistic violin/fiddle playback in the browser

Research date: 2026-12-12. Sizes marked "measured" were taken directly from the hosting servers or the GitHub API, using HTTP HEAD / content-length, the GitHub tree API, and `afinfo` on downloaded files.

## Q1. Free/open violin or fiddle sample sets: licence, quality, solo vs section, articulations, size

### Takeaway
The easiest drop-in is the pre-rendered General MIDI "violin"/"fiddle" sets from midi-js-soundfonts (FluidR3_GM, MusyngKite, FatBoy). Each has one sample per semitone, about 3 s long (or 6 s in the abcjs set). The fiddle range G3–B5 costs about 0.75 MB as plain MP3. They are CC BY / CC BY-SA, so attribution is needed. For real solo-violin quality with a clean licence, VSCO 2 CE "Solo Violin / Arco Vib" (CC0) is the best candidate, but it would need self-processing (trim, encode, loop points). Iowa MIS ("without restrictions") and Sonatina (CC Sampling Plus 1.0) are usable fallbacks. The Philharmonia and VPO terms are murkier. VCSL (CC0) has no violin.

### Cited Findings

**midi-js-soundfonts (gleitz; paulrosen fork used by abcjs)**
- Gleitz's README gives the licences: FluidR3_GM is "Released under Creative Commons Attribution 3.0 license" (source sf2 148 MB). MusyngKite is "Creative Commons Attribution Share-Alike 3.0" (source 1.75 GB). FatBoy is "Creative Commons Attribution Share-Alike 3.0" (source 320 MB). The repo code is MIT — [gleitz/midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts); [paulrosen fork](https://github.com/paulrosen/midi-js-soundfonts)
- The paulrosen fork adds an `abcjs` folder because "abcjs depends on the soundfont". The fork's page states no licence for that folder — [paulrosen/midi-js-soundfonts](https://github.com/paulrosen/midi-js-soundfonts)
- File format: each instrument is a single JS file with every note as a base64 data URI (`MIDI.Soundfont.violin = {"A0": "data:audio/mp3;base64,..."}`), 88 notes A0–C8. Per-note `.mp3` files also exist in `<kit>/violin-mp3/A4.mp3` form. Measured at [gleitz.github.io](https://gleitz.github.io/midi-js-soundfonts/MusyngKite/violin-mp3.js) and [paulrosen.github.io](https://paulrosen.github.io/midi-js-soundfonts/abcjs/violin-mp3/A4.mp3)
- Measured whole-instrument JS sizes (all 88 notes, base64, uncompressed transfer):

| Kit | violin-mp3.js | violin-ogg.js | fiddle-mp3.js | fiddle-ogg.js |
|---|---|---|---|---|
| FluidR3_GM | 2.87 MB | 3.65 MB | 2.87 MB | 3.66 MB |
| MusyngKite | 2.83 MB | 2.87 MB | 3.01 MB | 3.40 MB |
| FatBoy | 2.99 MB | 3.59 MB | 2.83 MB | 3.24 MB |

  Source: measured from `https://gleitz.github.io/midi-js-soundfonts/<kit>/<inst>-<fmt>.js`.
- Measured per-note MP3 folders in the paulrosen fork (gh-pages, GitHub API):
  - `FluidR3_GM/violin-mp3`: 88 files, 2.15 MB in total. G3–B5 (MIDI 55–83, 29 notes) is 0.74 MB.
  - `MusyngKite/violin-mp3`: 88 files, 2.12 MB. G3–B5 is 0.74 MB. The files are not byte-identical to FluidR3 (0 of 88 SHAs match), even though the sizes are the same.
  - `abcjs/violin-mp3`: 87 files, 10.3 MB. G3–B5 is 3.57 MB.
  - Source: [GitHub contents API, paulrosen/midi-js-soundfonts](https://github.com/paulrosen/midi-js-soundfonts)
- Measured sample length for A4: FluidR3_GM and MusyngKite are 3.16 s at about 64 kbps. The abcjs set is 6.0 s at about 159 kbps. These are rendered one-shots, with no loop points kept — measured with `afinfo` on [FluidR3 A4](https://paulrosen.github.io/midi-js-soundfonts/FluidR3_GM/violin-mp3/A4.mp3) and [abcjs A4](https://paulrosen.github.io/midi-js-soundfonts/abcjs/violin-mp3/A4.mp3)
- On quality, smplr's author says MusyngKite "sounds better but the samples are heavier" than FluidR3_GM — [smplr README](https://github.com/danigb/smplr)
- All are GM single-patch sets: one articulation (sustained arco, with vibrato baked in), sampled per semitone from multi-sampled SF2 sources. GM 41 is "violin" and GM 111 is "fiddle". The table above confirms that both names exist in all three kits.

**VSCO 2 Community Edition (Versilian Studios)**
- The licence is CC0-1.0, described as "An open-source orchestral library". An SFZ version (1.1.0) is released — [sgossner/VSCO-2-CE](https://github.com/sgossner/VSCO-2-CE)
- Measured violin contents from the repo tree (WAV):
  - `Strings/Solo Violin/Arco Vib`: 30 files, 74.4 MB
  - `Solo Violin/Pizz`: 44 files, 13.7 MB
  - `Solo Violin/Trem`: 27 files, 34.0 MB
  - `Solo Violin/spic` (spiccato): 60 files, 13.4 MB
  - `Violin Section/susVib`: 22 files, 46.0 MB, plus section Pizz, Spic and Trem
  - Last commit 2020-08-05
  - Source: [GitHub tree API for VSCO-2-CE](https://github.com/sgossner/VSCO-2-CE)
- It covers both solo and section violin. The solo sustain set has 30 samples, so it is sampled every few semitones and/or at several dynamics, and needs repitching. The spiccato set (60 files) suits fast dance-tune notes — same source.

**Versilian Community Sample Library (VCSL)**
- The licence is CC0 1.0 — [VCSL LICENSE](https://github.com/sgossner/VCSL)
- The Chordophones tree measured has harps, strumstick, dan tranh, pianos, harpsichords and "Psaltery, Bowed and Plucked" (33 files, 43 MB). There is no violin or fiddle — [VCSL repo tree](https://github.com/sgossner/VCSL). smplr's `Versilian` instrument wraps VCSL, with "partial support" — [smplr README](https://github.com/danigb/smplr)

**Sonatina Symphonic Orchestra (SSO)**
- Several sources list the licence as Creative Commons Sampling Plus 1.0 — [peastman/sso](https://github.com/peastman/sso); [SFZ Instruments catalogue](https://sfzinstruments.github.io/orchestra/sso)
- It has two solo violin instruments. Solo Violin 1 has more articulations. Solo Violin 2 has separate vibrato and non-vibrato samples, with CC 21 adding vibrato. The instrument with more articulations reportedly has no looped version — [peastman/sso](https://github.com/peastman/sso) (as summarised by search; README not fetched in full)
- Licence caveats:
  - A KVR user says Sampling Plus forbids using the work to advertise anything other than the derived work — [KVR forum](https://www.kvraudio.com/forum/viewtopic.php?p=4408987). This is a secondary source.
  - CC has retired Sampling Plus 1.0, and a Renoise repackage relabels SSO as CC BY-SA — [Renoise XRNI page](https://files.renoise.com/forum/downloads/Instruments/Zeograd-Sonatina_Symphonic_Orchestra_XRNI_version/description.html). Treat SSO's licence as usable but legally awkward (retired licence, no "verbatim redistribution for advertising").

**University of Iowa MIS**
- The official page says the samples "may be downloaded and used for any projects, without restrictions", and that they have been freely available since 1997 — [Iowa MIS](https://theremin.music.uiowa.edu/MIS.html)
- Recording details:
  - Recorded in an anechoic chamber (fully dry).
  - Pre-2011 sets: one Neumann KM84, 16-bit/44.1 kHz, chromatic scales at pp/mf/ff.
  - 2012 sets: 24-bit/96 kHz stereo single-note files.
  - Some instruments include arco/pizz/vib/non-vib.
  - Violin pages: [MISviolin](https://theremin.music.uiowa.edu/MISviolin.html), [MISviolin2012](https://theremin.music.uiowa.edu/MISviolin2012.html). Source: [Iowa MIS](https://theremin.music.uiowa.edu/MIS.html)
- It is unclear whether "without restrictions" is a formal licence. MetaFilter commenters debated this — [MetaFilter](https://metafilter.com/102076/Free-HighQuality-Musical-Instrument-Samples)

**Philharmonia Orchestra samples**
- The official site describes them as free to use and free to download — [Philharmonia sound samples](https://philharmonia.co.uk/audio-sound-samples/)
- Older terms (quoted on a 2012 mailing list): free to use "as you wish", including in commercial work, but they may not be sold or distributed "as-is", e.g. as a sampler instrument — [linux-audio-user list](https://lists.linuxaudio.org/hyperkitty/list/linux-audio-user@lists.linuxaudio.org/message/ZQSRHS2TQKGYSSSB27UE3RKSHWCL4QJ2). A GitHub mirror labels them CC BY-SA 3.0 — [skratchdot/philharmonia-samples](https://github.com/skratchdot/philharmonia-samples/). The sources conflict.
- The samples are short, multi-articulation single notes recorded for education (known from the site's purpose). Bundling them as playable instrument samples in a public app may break the "not distributed as-is / as a sampler instrument" clause.

**Virtual Playing Orchestra (VPO3, Paul Battersby)**
- The licence file says the website licence takes precedence. VPO3 is built from SSO (CC Sampling Plus 1.0), Mattias Westlund samples (CC BY-SA 3.0), and modified Philharmonia samples ("not given away as is") — [VPO3 license copy on zynthian](https://os.zynthian.org/factory_sfz/Other/VPO3-perf/Documentation/license.htm). That URL returned 404 at fetch time; the content comes from the search snippet. This makes it a licence patchwork inheriting SSO and Philharmonia constraints.

### Inferences
- **Fastest path.** Use per-note violin or fiddle MP3s from FluidR3_GM or MusyngKite, limited to the tune range: about 0.75 MB for G3–B5, or about 0.85–1 MB for G3–D6. Credit "FluidR3_GM (CC BY 3.0)" or "MusyngKite (CC BY-SA 3.0)" on an about page. CC BY-SA on audio assets does not force the app's code to be BY-SA, but any modified samples (re-encoded or trimmed) should be shared under BY-SA. FluidR3 (CC BY) is the least encumbered of the GM kits.
- **Best quality with a clean licence.** VSCO 2 CE Solo Violin Arco Vib (CC0, no attribution needed) and possibly spiccato for short notes. The WAVs total 74 MB, but re-encoded to mono Opus/AAC at 96 kbps and trimmed to about 2–3 s with a loop region, roughly 15–30 notes might come to about 0.5–1.5 MB (estimate, not measured).
- **Section vs solo.** For fiddle, use solo sets only. Section patches (VSCO Violin Section, GM "strings") sound wrong for trad music.
- **No real "fiddle" set.** I found no free, permissively licensed set recorded specifically as Irish/trad fiddle, and none with ornaments (cuts, rolls) or bow-style articulations. GM "fiddle" (program 111) is just a different GM patch, not a trad-fiddle recording.

### Gaps
- I did not measure how large the SSO solo violin folders are, or whether Iowa violin samples include vibrato and non-vibrato arco. The README and pages were not fetched in full.
- I could not confirm the current text of the Philharmonia terms or the VPO website licence.
- I found no published blind comparison of FluidR3, MusyngKite and FatBoy violin quality beyond smplr's one-line opinion.
- The original FluidR3 SF2 is widely described elsewhere as MIT, while gleitz says CC BY 3.0. I did not verify this here, so cite the gleitz statement and attribute anyway.

## Q2. JS libraries: maintenance, scheduling fit, looping, size

### Takeaway
**smplr** (MIT, v1.3.0, published 2026-11-30) fits the existing look-ahead scheduler best. It offers `start({note, time, duration})`, loop points, per-note `onStart`/`onEnded`, `notesToLoad`, nearest-note fallback with pitch-shifting, CacheStorage, and custom sample URLs or presets. **Tone.js Sampler** also works: repitching, `triggerAttackRelease(note, dur, time)`. **WebAudioFont** works but is GPL-3.0. **soundfont-player** is abandoned (last release 2020). **SpessaSynth** and **js-synthesizer** (full SF2 synths) give real SF2 loops and envelopes but are heavier and MIDI-message-oriented.

### Cited Findings
- **npm versions (measured from registry.npmjs.org, 2026-12-12):**

| Package | Version | Published | Licence |
|---|---|---|---|
| smplr | 1.3.0 | 2026-11-30 | MIT |
| soundfont-player | 0.12.0 | 2020-01-27 | MIT |
| webaudiofont | 3.0.4 | 2022-06-28 | GPL-3.0-or-later |
| tone | 15.1.22 | 2025-04-27 | MIT |
| spessasynth_lib | 4.4.13 | 2026-12-07 | Apache-2.0 |
| js-synthesizer | 1.13.0 | 2026-04-20 | BSD-3-Clause |
| abcjs | 6.7.3 | 2026-11-18 | MIT |

  Source: [npm registry](https://registry.npmjs.org/smplr)

- **smplr**
  - Licence and default kit: MIT. Instruments include `Soundfont` (gleitz MusyngKite by default, or `kit: "FluidR3_GM"`), `Soundfont2` (reads .sf2 directly), `Sampler` (custom `buffers` map or `SmplrPreset` with `baseUrl` and `formats: ["ogg"]`), `Versilian`, `SplendidGrandPiano` and others — [smplr README](https://github.com/danigb/smplr)
  - Scheduling: "Schedule notes via the `time` and `duration` properties (both in seconds)". `start()` returns a stop handle. A `Scheduler(context, { lookaheadMs: 100, intervalMs: 25 })` can be tuned. `onStart` "fires slightly before the audio actually starts", by up to the lookahead (200 ms by default) — same source.
  - Looping: `loop`, `loopStart` and `loopEnd` (seconds) per note. Soundfont has `loadLoopData: true`, but "This feature is still experimental and can produces clicks on lot of instruments" — same source.
  - Loading: `notesToLoad: { notes: [...] }` loads only the needed samples. `fallback: "nearest"` plays the nearest loaded note pitch-shifted. `setDetune(cents)`. `instrumentUrl` points to a self-hosted MIDI.js-format file. `onLoadProgress` is available. `storage: CacheStorage()` uses the Cache API (HTTPS only) — same source.
  - Default samples are hosted on GitHub Pages, which rate-limits requests — same source.
- **WebAudioFont**
  - API: `queueWaveTable(audioContext, target, preset, when, pitch, duration, volume, slides)`. It returns an envelope that can be cancelled. `slides` gives pitch bends, which could be used for slides into notes — [surikov/webaudiofont](https://github.com/surikov/webaudiofont)
  - Instruments: 11 violin presets (GM 40, files 447–457) from Aspirin, Chaos, FluidR3_GM, GeneralUserGS, JCLive, SBLive and SoundBlasterOld — same source.
  - Licence: the code is GPL-3.0. The author offers other licences on request. The sounds come from the GeneralUserGS and FluidR3 soundfonts — same source.
  - Activity: 291 commits, last npm release 2022 — [npm](https://registry.npmjs.org/webaudiofont)
- **soundfont-player** (danigb): last release 0.12.0 in January 2020. It is effectively superseded by smplr, from the same author — [npm](https://registry.npmjs.org/soundfont-player)
- **Tone.js Sampler**
  - Takes a map of note to URL plus `baseUrl`. "Samples are automatically repitched", so not every pitch needs a sample.
  - `triggerAttackRelease(notes, duration, time?, velocity?)`, with `attack`, `release` and `curve` options and an `onload` callback.
  - The docs page does not cover looping.
  - Source: [Tone.js Sampler docs](https://tonejs.github.io/docs/15.1.22/classes/Sampler.html)
- **SpessaSynth (spessasynth_lib)**
  - Plays SF2/SF3/DLS through an AudioWorklet ("Does not stop playing even when the main thread is frozen!").
  - SF3 (Ogg Vorbis-compressed SF2) is supported via stbvorbis.js. No soundfont is bundled.
  - The README example uses immediate `noteOn(0, 52, 127)`. Timed scheduling is not shown on the README.
  - Apache-2.0, actively developed (v4.4.x, December 2026).
  - Source: [spessasus/spessasynth_lib](https://github.com/spessasus/spessasynth_lib)
- **js-synthesizer** (FluidSynth compiled to WASM): BSD-3-Clause, v1.13.0 (2026-04) — [npm](https://registry.npmjs.org/js-synthesizer). I did not fetch further details. FluidSynth's WASM build is known to be large (several hundred KB or more), but this is unverified here.

### Inferences
- **smplr Sampler (recommended).** Use `Sampler` with a custom preset or `buffers` pointing at self-hosted, Workbox-precached files in the app's own origin. This avoids the GitHub Pages rate limit and offline failures. Keep the app's own look-ahead scheduler and call `start({note, time, duration})` with AudioContext times. Drive highlighting from the app's own scheduled times rather than from smplr's `onStart`, which fires early.
- **Speed control.** The 50–100% speed requirement is not a problem for one-shot samplers. Note times scale, pitch does not, and the sample is simply cut and released at `time + duration`. Slow speeds lengthen notes, though: a long note at 50% can exceed a 3 s one-shot, which is the case for loops (Q4).
- **SF2-native options.** SpessaSynth and js-synthesizer play SF2 loop points and envelopes faithfully. A small SF3 holding only a violin preset could be very compact. But they take MIDI-style events, so sample-accurate scheduling would mean using their sequencer or timed-event APIs (not verified). That makes them more complex than the current per-note scheduling model.
- **Avoid GPL code.** Skip WebAudioFont unless the app accepts GPL obligations.

### Gaps
- I did not measure minified bundle sizes for smplr, Tone.js and SpessaSynth. Bundlephobia was not checked.
- SpessaSynth's API for scheduling notes at a future time is unverified.

## Q3. abcjs's built-in synth

### Takeaway
abcjs 6.7.3 defaults to per-note MP3s from `paulrosen.github.io/midi-js-soundfonts/FluidR3_GM/`. MusyngKite and the original `abcjs` sets are alternatives. `soundFontUrl` can point to self-hosted files in the same folder layout, which makes it work offline. However, it pre-renders the whole tune into one AudioBuffer through OfflineAudioContext (`prime()`). Changing speed via `setWarp` destroys and re-primes the buffer, and there is no looping, so notes are cut off at sample length. Highlighting comes from `TimingCallbacks`/CursorControl (`onEvent`, `onBeat`), which run on its own timer rather than on the app's scheduler.

### Cited Findings
- **Soundfont URLs.** abcjs source `src/synth/create-synth.js` sets:
  - `originalSoundFontUrl = "https://paulrosen.github.io/midi-js-soundfonts/abcjs/"`
  - `defaultSoundFontUrl = ".../FluidR3_GM/"`
  - `alternateSoundFontUrl = ".../MusyngKite/"`
  - `self.soundFontUrl = params.soundFontUrl ? params.soundFontUrl : defaultSoundFontUrl`
  - The volume multiplier is 3.0 for the FluidR3/MusyngKite URLs, 0.4 for the original abcjs URL, and 1.0 for custom URLs.
  - Source: [abcjs create-synth.js](https://github.com/paulrosen/abcjs/blob/main/src/synth/create-synth.js)
- **Docs on self-hosting.** By default, sound fonts load from the midi-js-soundfonts GitHub repo, and "This can be replaced if the new sound font follows the same format". The default fonts need an internet connection — [abcjs docs: synthesized sound](https://docs.abcjs.net/audio/synthesized-sound.html). The old paulrosen.github.io/abcjs docs now redirect to docs.abcjs.net.
- **`CreateSynth.init()` options:**
  - Top level: `audioContext`, `visualObj`, `sequence`, `millisecondsPerMeasure`, `debugCallback`.
  - `options.soundFontUrl`, `soundFontVolumeMultiplier`, `programOffsets`, `fadeLength` (200 ms by default), `sequenceCallback`, `callbackContext`, `onEnded`, `pan`.
  - `prime()` returns `{status, duration}`. Then `start/pause/resume/seek(percent, units)/stop`.
  - Source: [abcjs docs](https://docs.abcjs.net/audio/synthesized-sound.html)
- **Rendering model.**
  - `place-note.js` creates an `OfflineAudioContext` per note, plays the note's buffer with gain and a linear fade (`fadeTimeSec`), and applies `playbackRate` only for cents offsets.
  - `create-synth.js` builds one `createBuffer(2, totalSamples, ...)` for the whole tune and plays it through one `createBufferSource`.
  - Missing notes are skipped, leaving "a blank spot in the audio".
  - Source: [abcjs place-note.js](https://github.com/paulrosen/abcjs/blob/main/src/synth/place-note.js); [create-synth.js](https://github.com/paulrosen/abcjs/blob/main/src/synth/create-synth.js)
- **Speed changes.** `SynthController.setWarp(newWarp)` calls `self.destroy()` and then `self.go()`, which rebuilds the buffer, and restores the progress percentage — [abcjs synth-controller.js](https://github.com/paulrosen/abcjs/blob/main/src/synth/synth-controller.js). The docs describe `setWarp(percent)` as taking effect immediately if music is playing — [abcjs docs](https://docs.abcjs.net/audio/synthesized-sound.html)
- **Timing callbacks.** CursorControl provides:
  - `onEvent(event)` per note, rest or bar, with `elements`, `measureStart`, `left`, `top`, `height`, `width`
  - `onBeat(beatNumber, totalBeats, totalTime)`, with subdivisions via `beatSubdivisions`
  - `onReady`, `onStart`, `onFinished`, `onLineEnd`
  - Source: [abcjs docs](https://docs.abcjs.net/audio/synthesized-sound.html)
- **Folder layout.** The URL layout abcjs fetches is `<soundFontUrl><instrument>-mp3/<NoteName>.mp3`, e.g. `violin-mp3/A4.mp3`, with flat names (Db, Eb, Gb, Ab, Bb). Measured: these URLs return 200, and `abcjs/violin-mp3.js` returns 404 — [paulrosen.github.io](https://paulrosen.github.io/midi-js-soundfonts/FluidR3_GM/violin-mp3/A4.mp3)
- abcjs is at version 6.7.3 (package.json, published 2026-11-18) — [npm](https://registry.npmjs.org/abcjs)

### Inferences
- **Self-hosted per-note MP3s are reusable.** The FluidR3_GM, MusyngKite or abcjs violin files can be copied into `public/soundfont/violin-mp3/` and served to abcjs (`soundFontUrl: "/soundfont/"`) or to smplr/a custom sampler. The format is the same simple per-note MP3 layout.
- **abcjs's synth is a poor fit for this app's architecture:**
  - Re-priming on every speed change takes seconds of OfflineAudioContext rendering on phones.
  - Its timing callbacks would replace, not complement, the app's AudioContext-scheduled highlighting.
  - Notes longer than the sample (3.16 s FluidR3, 6 s abcjs set) go silent.
  - A practical hybrid: use only abcjs's sample files (or its `synth.getMidiFile` / sequence data), and play them through the app's own scheduler with a sampler.
- **The `abcjs` set is a heavier option.** It is about 4–5× heavier per note (159 kbps, 6 s), likely giving longer sustains and higher bitrate. It covers longer notes at slow speeds but costs about 3.6 MB for G3–B5.

### Gaps
- I did not test perceptual quality differences between the `abcjs`, FluidR3_GM and MusyngKite violin sets.
- I did not verify whether `TimingCallbacks` drifts relative to audio on mobile.

## Q4. Practical techniques: looped sustains, round-robin, pitch-shifting, legato, reverb

### Takeaway
Fiddle tunes are mostly short notes (quavers at about 100–120 bpm, roughly 0.25–0.6 s at 50–100% speed). One-shot samples of about 3 s cover nearly everything. Add loop points (`AudioBufferSourceNode.loop`, `loopStart`, `loopEnd`) only for long notes at slow speeds. Pitch-shift from every 2–4 semitones to cut size. Use short release ramps, per-note slight detune or gain variation as cheap "round-robin", and a small ConvolverNode or algorithmic reverb, especially for dry sources like Iowa's anechoic recordings.

### Cited Findings
- smplr supports per-note `loop`, `loopStart` and `loopEnd` in seconds. If unspecified, they default to 0 and the full duration — [smplr README](https://github.com/danigb/smplr)
- smplr's experimental SF2 loop data "can produces clicks on lot of instruments" — same source. This suggests hand-picked or zero-crossing loop points are needed for violin.
- Pitch-shifting from fewer samples:
  - smplr: `fallback: "nearest"` (pitch-shifted nearest loaded note) and `setDetune` — [smplr README](https://github.com/danigb/smplr)
  - Tone.Sampler automatically repitches to cover missing pitches — [Tone.js docs](https://tonejs.github.io/docs/15.1.22/classes/Sampler.html)
  - abcjs uses `playbackRate` for cent offsets — [place-note.js](https://github.com/paulrosen/abcjs/blob/main/src/synth/place-note.js)
- Humanizing: smplr's Sequencer has `humanize: { timingMs, velocity }` randomisation — [smplr README](https://github.com/danigb/smplr). For a tutor that highlights notes, timing humanisation should be off, or limited to velocity.
- `maxVoices` releases the oldest voice with a fade of about 10 ms when exceeded — [smplr README](https://github.com/danigb/smplr). Setting `maxVoices: 1` or 2 gives a monophonic, crossfaded "legato-ish" behaviour.
- VSCO 2 CE includes a 60-file solo violin spiccato set. Short bowed-note samples suit fast reels and jigs better than sustained arco — [VSCO-2-CE tree](https://github.com/sgossner/VSCO-2-CE)
- Iowa MIS samples were recorded in an anechoic chamber — [Iowa MIS](https://theremin.music.uiowa.edu/MIS.html). Reverb is essential with that source.

### Inferences
- **Looping long notes.** Within `[time, time + dur]`, start an `AudioBufferSourceNode` with `loop = true` and `loopStart`/`loopEnd` inside the steady vibrato section, chosen at zero crossings about one vibrato cycle apart (roughly 150–200 ms). Then `gain.setTargetAtTime(0, end, 0.03)` and `stop(end + 0.2)`. This is sample-accurate because all times are AudioContext times.
- **Legato.** Overlap the next note's attack by 10–30 ms with a short crossfade. Optionally use a softer attack sample, or skip the first 20–40 ms of the sample (`start(when, offset)`) for slurred notes, to soften the bow attack. Real legato transitions are not available in any free set found.
- **Round-robin.** No free GM set has round-robins. Approximate them with ±3–5 cents of random detune and ±1–2 dB of gain per note, or alternate between two adjacent-pitch samples repitched.
- **Reverb.** One `ConvolverNode` with a small room impulse response (a short IR of 0.5–1 s, mono, about 20–50 KB as Opus), or a generated noise-decay IR built at runtime (zero download), mixed at about 10–20% wet.
- **Download size.** Sample every 3 semitones from G3 to E6 (about 11 samples). As mono Opus/AAC at 64–96 kbps × 2–3 s, that is roughly 200–400 KB in total (estimate).

### Gaps
- I found no published loop-point data for the VSCO or Iowa violin samples. Loop points would need to be made by hand, e.g. in Audacity or with SFZ editing.
- I found no source quantifying the audible quality loss from repitching violin samples over ±1.5 semitones; vibrato rate shifts with repitching.

## Q5. Offline caching with Workbox and typical download sizes

### Takeaway
Put the sample files in the Vite `public/` folder and include them in vite-plugin-pwa's precache (`globPatterns` including `mp3/ogg/m4a/opus`, raising `maximumFileSizeToCacheInBytes` if needed). Alternatively, use a `CacheFirst` runtime route and warm it on first use. Because samples are fetched with `fetch()`/`decodeAudioData` (not `<audio>` elements), the Range-request caveats in the Workbox media guide do not apply. Typical totals: about 0.75 MB (one GM violin set, G3–B5), 2.1–2.9 MB (a full 88-note GM instrument), about 3.6 MB (abcjs-set violin G3–B5).

### Cited Findings
- The Workbox media guide applies to `<audio>`/`<video>` playback:
  - Media relies on `Range` requests, so it needs `workbox-range-requests`.
  - Media must be pre-added to the cache (precache, `cache.add()`, `warmRuntimeCache`), because runtime caching fails when "only partial content is fetched from the network during playback".
  - It recommends `CacheFirst` with `CacheableResponsePlugin({statuses: [200]})`, and warns that media "can be quite large and exceed storage quotas".
  - Source: [Chrome Developers: Serving cached audio and video](https://developer.chrome.com/docs/workbox/serving-cached-audio-and-video)
- smplr has its own `CacheStorage` backend using the Cache API, which needs HTTPS. The README suggests `vite-plugin-mkcert` for local Vite dev — [smplr README](https://github.com/danigb/smplr)
- Measured size reference points: see the Q1 tables. FluidR3/MusyngKite per-note violin, G3–B5: 0.74 MB. Full 88 notes: 2.1–2.2 MB as MP3 files, or 2.8–3.7 MB as base64 JS. abcjs set G3–B5: 3.57 MB — [paulrosen/midi-js-soundfonts](https://github.com/paulrosen/midi-js-soundfonts); [gleitz.github.io](https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/violin-mp3.js)

### Inferences
- **Precache via vite-plugin-pwa.** For small self-hosted sets (under about 1 MB), precache with `workbox.globPatterns: ['**/*.{js,css,html,mp3,ogg,m4a,webm}']`. The default `maximumFileSizeToCacheInBytes` is 2 MiB per file. Individual per-note files are well under that, but the base64 `*-mp3.js` bundles (2.8–3.7 MB) would exceed it, which is another reason to prefer per-note files.
- **Runtime cache for larger sets.** Use `runtimeCaching` with `urlPattern: /\/samples\//`, `handler: 'CacheFirst'`, and a dedicated `cacheName`. Warm it after first load so offline works without bloating the install.
- **Format.** Use per-note files rather than the base64 JS bundles. Base64 adds about 33% and forces loading all 88 notes; per-note files allow loading only the tune's range. Prefer Opus-in-WebM or AAC/M4A for size, with MP3 as the universal fallback. Note that Safari's Ogg Vorbis support has historically been limited, which is why abcjs and smplr default to MP3 (general knowledge, not verified in this session).
- **Avoid CDN dependencies.** Don't depend on gleitz.github.io or paulrosen.github.io at runtime. GitHub Pages rate-limits requests (smplr README), and a third-party origin complicates offline caching (opaque responses unless CORS is used).

### Gaps
- I did not verify the exact current default of vite-plugin-pwa's `maximumFileSizeToCacheInBytes`. The Workbox default is 2 MiB, but it was not checked this session.
- I did not compare the sizes of re-encoding the GM samples to Opus or AAC.
