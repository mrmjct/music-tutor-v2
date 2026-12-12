# Neural, recorded-audio and other non-traditional options for realistic fiddle playback (and what comparable apps use)

Research date: December 2026. The research budget was about 18 tool calls. Several items below are marked as gaps because primary pages did not give the detail (for example, model file sizes or the exact sample sources products use).

## 1. Neural audio synthesis in the browser (DDSP, RAVE, MIDI-to-audio models)

### Takeaway
Only one neural violin path runs in the browser today: Magenta.js's DDSP module, a TensorFlow.js port of the Tone Transfer violin model. It is driven by audio features (f0 and loudness) that normally come from the SPICE pitch model, not from MIDI. Feeding it score-derived f0/loudness curves should be possible, but without the MIDI-DDSP expression layer the result is likely to sound "synth-like" rather than like a performance. MIDI-DDSP, the model that renders a violin from MIDI, is Python-only and was archived in February 2024. I found no finished browser version of RAVE. Neural synthesis is a research or experiment route, not a production route, for this app in 2026.

### Cited Findings
**DDSP / Tone Transfer / Magenta.js**
- Tone Transfer ran an early version of DDSP in TensorFlow.js. It was described as a fully in-browser deployment of DDSP that would become part of magenta.js. — [Tone Transfer: In-Browser Interactive Neural Audio Synthesis (IUI 2021 workshop paper)](https://ceur-ws.org/Vol-2903/IUI21WS-HAIGEN-3.pdf)
- Tone Transfer takes audio input and uses Google's SPICE model to extract pitch. The pipeline is audio-driven, not MIDI-driven. — [Tone Transfer paper](https://ceur-ws.org/Vol-2903/IUI21WS-HAIGEN-3.pdf); [Magenta Tone Transfer page](https://magenta.withgoogle.com/tone-transfer)
- Tone Transfer's pre-trained models included violin, flute, saxophone and trumpet. — [Ganis et al., Real-time Timbre Transfer and Sound Synthesis using DDSP (arXiv 2103.07220)](https://arxiv.org/pdf/2103.07220)
- The magenta-js repo `music/src` contains both `ddsp` and `spice` folders, so they ship as part of `@magenta/music`. The top-level README still advertises only MusicVAE, MelodyRNN, DrumsRNN, PerformanceRNN and ImprovRNN. The licence is Apache-2.0. — [magenta-js music/src](https://github.com/magenta/magenta-js/tree/master/music/src); [magenta-js repo](https://github.com/magenta/magenta-js)
- The DDSP module's README says to construct `DDSP` with a checkpoint URL (the example URL is the violin checkpoint), call `initialize()`, then call `synthesize(audioFeatures)`, where AudioFeatures are "derived from the SPICE class". It also mentions 4 preset checkpoints in `music/checkpoints` and a demo at `music/demos/ddsp_tone_transfer.html`. — [magenta-js music/src/ddsp](https://github.com/magenta/magenta-js/tree/master/music/src/ddsp)
- GitHub pages showed no recent release or commit dates for magenta-js. The Releases section is empty, and there is no archive banner. — [magenta-js repo](https://github.com/magenta/magenta-js)
- Ganis et al. note that DDSP in the browser relies on TensorFlow.js for speed, and that accuracy needed custom kernels on the WebGL backend. — [arXiv 2103.07220](https://arxiv.org/pdf/2103.07220)
- Model size: the original DDSP violin decoder is about 6M parameters, and a "tiny" variant is about 240k parameters. The DDSP authors note that the original models were not optimised for size. — [DDSP demo page](https://storage.googleapis.com/ddsp/index.html)
- In Google's "Sounds of India" TF.js DDSP deployment, compressing constant tensors cut one model from 10 MB to 300 KB. The Bansuri model's on-disk size shrank about 20x without a clear quality loss, so DDSP models can be made phone-sized. — [TensorFlow blog, Creating Sounds of India (Aug 2020)](https://blog.tensorflow.org/2020/08/creating-sounds-of-india-with-tensorflow.html)

**MIDI-DDSP (the model that renders MIDI to violin)**
- MIDI-DDSP is a hierarchical model built on DDSP for synthesising MIDI. It has note-level expression controls and 13 URMP instruments, including violin. It runs as a Python/TensorFlow CLI (`midi_ddsp_synthesize`) and in Colab. The licence is Apache-2.0. — [magenta/midi-ddsp](https://github.com/magenta/midi-ddsp); [project page](https://midi-ddsp.github.io/)
- The repo was archived (read-only) on 1 Feb 2024, and its Hugging Face demo is "no longer functional". No browser/JS build exists. — [magenta/midi-ddsp](https://github.com/magenta/midi-ddsp)
- MIDI2Params is research that adds MIDI controllability to DDSP. Code and weights would need porting to TF.js. — [Learnable MIDI Synthesis (midi2params)](https://rodrigo-castellon.github.io/midi2params/)

**RAVE (IRCAM)**
- RAVE has a causal (lower-latency) mode and an "onnx" config (noiseless v1). Its documented realtime path is the nn~ external for Max/MSP and Pure Data, not browsers. — [acids-ircam/RAVE](https://github.com/acids-ircam/RAVE)
- A user trying to deploy a RAVE model in a web application hit assertion errors converting TorchScript to ONNX. The search result showed no reply. — [RAVE discussion #263](https://www.github.com/acids-ircam/RAVE/discussions/263)
- The RAVE VST project says not to expect updates or support "until further notice" (effectively unmaintained). — [acids-ircam/rave_vst](https://github.com/acids-ircam/rave_vst)
- RAVE is a timbre-transfer autoencoder (audio in, audio out), so it needs an audio or latent input signal rather than notes. This matches the README's description of usage with nn~. — [acids-ircam/RAVE](https://github.com/acids-ircam/RAVE)
- Precedent for heavy audio models in the browser via ONNX: demucs-js runs at about 3x realtime with WebGPU, but some ops had to be pulled out of the ONNX graph. — [bakkot/demucs-js](https://github.com/bakkot/demucs-js)

### Inferences
- A fiddle tutor could feed Magenta's DDSP violin a synthetic f0 curve (step function from ABC pitches, plus optional vibrato or slides) and a loudness envelope per note. That bypasses SPICE, and per-note timing would be exact because the app writes the curves. Inference speed on phones, the quality of articulation (bow changes, cuts and rolls), and whether `synthesize()` accepts hand-made features without SPICE internals are all unverified.
- DDSP renders whole buffers rather than events, so it fits the "pre-render the tune, then play the buffer" design (section 2) better than live scheduling.
- Maintenance risk is high. MIDI-DDSP is archived, magenta-js shows little sign of activity, and TF.js WebGL kernel quirks were already an issue in 2021. Treat neural options as an experiment, not a dependency.
- RAVE is a poor fit because it transforms audio and has no working web runtime.

### Gaps
- Exact file size of the magenta-js DDSP violin checkpoint, and real-time factor on mid-range phones: not found.
- Whether `DDSP.synthesize()` can take arbitrary f0/loudness arrays without running SPICE: the README implies the features come from SPICE, but I did not read the source.
- I found no newer (2024–2026) open, browser-ready score-to-violin neural model. Newer research models may exist, but none surfaced with web deployment.

## 2. Offline pre-rendering and speed changes (re-render vs. time-stretch)

### Takeaway
Pre-rendering each tune into an AudioBuffer is well supported. Options include OfflineAudioContext with the app's own sampler, js-synthesizer (FluidSynth WASM, with a `render()` method), or SpessaSynth (pure JS, OfflineAudioContext export). Note timings stay exactly known from the score. At 50–100% speed, re-rendering at the new tempo is the cleanest approach because there are no stretch artefacts and sampler renders are fast. High-quality time-stretching is the fallback for anything that cannot be re-rendered cheaply, such as real recordings or neural output. Signalsmith Stretch has an official MIT-licensed Web Audio/WASM package. Rubber Band is GPL or paid commercial.

### Cited Findings
- js-synthesizer uses a WebAssembly build of FluidSynth as its engine. Besides Web Audio nodes, it can render without Web Audio via a `render()` method. SF3 (compressed) soundfonts need the libsndfile build (`libfluidsynth-2.3.0-with-libsndfile.js`). — [js-synthesizer (npm)](https://npmjs.com/package/js-synthesizer)
- spessasynth_core supports "both real-time and offline synthesis". spessasynth_lib can export audio via OfflineAudioContext, and the project is pure JS/Web Audio with no dependencies. — [spessasynth_core](https://github.com/spessasus/spessasynth_core); [spessasynth_lib](https://github.com/spessasus/spessasynth_lib)
- The SpessaSynth README concedes it "might not sound as good as other synthesizers (e.g. FluidSynth or BASSMIDI)" and that performance is "questionable, especially on mobile devices". — [SpessaSynth README via search snippet](https://github.com:443/spessasus/SpessaSynth)
- Signalsmith Stretch has an official npm package (`signalsmith-stretch`, v1.3.2) built on WASM and AudioWorklet, in UMD and ES-module builds. The API is `SignalsmithStretch(audioContext)`, which returns an AudioNode. It provides `addBuffers()`, `schedule({rate, semitones, tonalityHz, formant…, loop points})`, `inputTime`, `setUpdateInterval()` (for reporting the input position, useful for note highlighting), `latency()`, and "default"/"cheaper" presets. — [signalsmith-stretch README](https://unpkg.com/signalsmith-stretch@1.3.2/README.md)
- Signalsmith Stretch is a C++11 library that supports real-time and offline rendering. The upstream library is MIT-licensed, per Qt's third-party attribution. — [Qt attribution: Signalsmith Stretch](https://doc.qt.io/QT-6/qtmultimedia-attribution-signalsmith-stretch.html); [npm](https://npmjs.com/package/signalsmith-stretch)
- Rubber Band Library is GPL (v2 or later). Distributing under other terms requires a commercial licence, which has no royalties or expiry. A WASM build exists (rubberband-wasm). — [Breakfast Quay licence page](https://breakfastquay.com/rubberband/license.html); [Daninet/rubberband-wasm](https://www.github.com/Daninet/rubberband-wasm)
- A SoundTouch AudioWorklet package (`@soundtouchjs/audio-worklet`) exists. — [@soundtouchjs/audio-worklet README](https://cdn.jsdelivr.net/npm/@soundtouchjs/audio-worklet@2.0.3/README.md)

### Inferences
- Recommended design: render the tune (or each phrase) at the chosen tempo into an AudioBuffer with OfflineAudioContext or a WASM synth, and cache it in memory or IndexedDB. Play it with AudioBufferSourceNode, and drive highlighting from `audioContext.currentTime` minus the start time, mapped through the score-derived note-onset table scaled by the tempo factor. Changing speed means a fresh render, which takes well under a second for a monophonic tune on any modern phone (unbenchmarked estimate).
- Time-stretching a 100% render down to 50% doubles the length of transients and vibrato. Even good stretchers smear bow attacks at 2x, so re-rendering is preferable for synthesised sources. Stretching is only needed for real recordings (whole-tune or user recordings).
- If stretching is used, Signalsmith is the licence-safe pick (MIT). Rubber Band's GPL is awkward for a closed-source app, and SoundTouch's licence should be checked (see gaps).
- Pre-rendering also lets the app use a heavier engine (larger SF2, convolution reverb, DDSP) without real-time CPU limits on phones.

### Gaps
- SoundTouch/soundtouchjs licence: I did not verify it. It is widely reported as LGPL-2.1, but treat that as unconfirmed.
- Benchmarks of render speed for js-synthesizer or SpessaSynth on phones: not found.
- Server-side rendering with a commercial instrument (for example, a Kontakt violin rendered to audio and shipped as MP3 per tune). Technically trivial, but whether a rendered tune counts as an allowed "music production" or a disallowed "sample-based product" depends on the EULA (see section 4). It also breaks the "any tune from The Session" flow unless a server is kept running.

## 3. Using real recordings (per-note sets or the user's own)

### Takeaway
A self-recorded, per-note fiddle sample set is licence-clean and plausible. Products that teach Irish tunes by ear (Celtic Tutor, fiddle-online.com, Tradcara) rely on real human recordings, often of whole phrases, with slow-down tools, rather than synthesis. I found no authoritative source on how many samples a fiddle set needs, so the sizing below is inference.

### Cited Findings
- Celtic Tutor uses "spiral learning": loop a single bar at a playable tempo until it is learned by ear. It targets players who can't read music. — [Celtic Tutor (AppAdvice)](https://appadvice.com/app/celtic-tutor/556431288)
- fiddle-online.com provides phrase audios that play the A1 phrase slowly enough to learn and repeat automatically. These are real recordings. — [fiddle-online.com blog](https://fiddle-online.com/blog/category/pointers/)
- Little Session: Irish Tunes offers a speed slider and a melody-first, phrase-by-phrase play-along trainer. Tradcara offers slow-down, looping of whole tunes, sections or bars, and tune-book features. These come from App Store descriptions with few reviews. — [Little Session (App Store)](https://apps.apple.com/app/id6761542965); [App Store listing](https://apps.apple.com/app/id6793629453)
- General slow-down apps (Woodshed Tunes, Slow Player) change speed without changing pitch, applied to any recording. — [Woodshed Tunes](https://apps.apple.com/app/id6768061433); [Slow Player](https://apps.apple.com/us/app/slow-player/id424854443?uo=4)
- Real-sample violin soundfonts have known flaws. FluidR3's violin has a sluggish attack that makes fast notes hard to hear, and one sample (G#5–C#6) is notably flat. — [MuseScore forum: violin attack and 32nd notes](https://musescore.org/en/node/289785); [MuseScore forum: FluidR3Mono violin B6 out of tune](https://musescore.org/en/node/85636)

### Inferences
- Sizing a self-recorded set for G3–B6 (about 41 semitones; G3–E6 covers nearly all Irish repertoire). Fully chromatic sampling at one dynamic is about 41 notes. Sampling every 2–3 semitones and repitching by ±1 semitone is about 15–20 notes, which is acceptable for a solo instrument. Useful extra layers for Irish style: (a) a short détaché or "light" attack for fast reels, (b) a sustained or long-bow version for slow airs and long notes (loopable sustain), and optionally (c) a short ornamented "cut" grace note (or synthesise cuts as a very short neighbouring note). One dynamic is enough for a tutor. Two articulations x about 20 pitches is about 40 clips, roughly 2–4 MB as compressed Opus or AAC mono. That is small enough to precache in a PWA service worker.
- Legato is the hard part with per-note samples, because separate attacks on every note sound "chopped". Mitigations: crossfade into the sustain portion of the next note without its attack for slurred notes, which ABC slurs indicate, or record a few legato transitions. Real slurred-transition sampling multiplies the recording effort and is probably not worth it.
- Recordings must be tuned (A=440), have their onsets trimmed consistently (onset at sample 0, or a stored offset), and be dry, with reverb added in Web Audio. Otherwise per-note highlighting drifts against the audible attack.
- User's own recordings: the user could record whole phrases on their own fiddle as a reference. Timing would then come from onset detection or alignment rather than the score, which adds complexity. Recording note-by-note to build a personal sample set is a niche feature.
- Recording your own set gives full licence ownership, which is the cleanest option for a public web app.

### Gaps
- I found no published guidance specific to fiddle sampling (for example, how many round-robins or dynamics are needed for realism). The figures above are reasoned estimates.
- I did not survey free or CC-licensed violin sample sets (VSCO 2 CE, Philharmonia, University of Iowa MIS) in this pass. Another researcher may cover classic samples.

## 4. Commercial and hosted options and their licence restrictions

### Takeaway
Typical commercial sample-library EULAs allow using samples in finished music but forbid redistributing them, raw or embedded, in another instrument, sample-based product or library. Shipping their samples inside a web app that plays arbitrary tunes is almost certainly forbidden without a custom licence. Rendering finished audio of specific tunes is closer to permitted "audio production", but the wording varies by vendor. I found no public, priced "render violin from MIDI" API aimed at web apps.

### Cited Findings
- Native Instruments restricts using its samples "for the creation of a sound library or as a sound library for any kind of synthesizer, virtual instrument, sample library, sample-based product or other musical instrument". It allows commercial or non-commercial "music and audio productions". — [Native Instruments EULA](https://www.native-instruments.com/pages/end-user-license-agreement)
- Sample Logic "expressly forbids any inclusion of content … into any other virtual instrument or library of any kind". — [Sample Logic terms](https://samplelogic.com/terms-license-agreement)
- UJAM prohibits distributing samples "as they are", commercially or free. Loopmasters forbids including samples, modified or not, in any sample library or virtual instrument product. Waves bars sublicensing samples as source material for any other sample, even when modified. — [UJAM](https://support.ujam.com/hc/en-us/articles/19150255158428); [Loopmasters](https://help.loopmasters.com/hc/en-us/articles/7718351143316); [Waves](https://www.waves.com/legal/samples-library-terms-of-use)
- Muse Strings (MuseScore's free Muse Sounds library, with solo Violin 1 and 2) is free for use in compositions. It installs via Muse Hub as a desktop library and is not a web-redistributable asset. — [Muse Strings PDF](https://musescore.org/sites/musescore.org/files/2024-12/Muse%20Sounds%20-%20Muse%20Strings.pdf); [Installing Muse Sounds](https://musescore.org/en/handbook/4/installing-muse-sounds)

### Inferences
- A tune-tutor app that plays arbitrary ABC from The Session counts as an "instrument" in EULA terms, so it falls into the forbidden category for off-the-shelf libraries. A bespoke licence from a vendor, or commissioning recordings with a full buyout, is the only commercial route.
- Pre-rendering a fixed curated set of tunes server-side with a commercial violin, shipping MP3s, may fit "audio productions" under some EULAs. It does not scale to user-searched tunes, and it needs a server, which conflicts with the offline-first goal for new tunes.
- The licence-safe ranking: self-recorded samples, then permissively licensed soundfonts (verify each), then your own synthesis or DDSP (Apache-2.0 code and weights, though check the training data terms), then commercial libraries (avoid).

### Gaps
- I found no hosted "MIDI-to-realistic-violin" rendering API with public pricing and web-redistribution terms in this pass.
- Licences for specific "app/game-friendly" sample vendors (royalty-free game audio libraries) were not checked.

## 5. What comparable apps use for violin playback, and user opinions

### Takeaway
Mainstream notation and tutor products use sample-based playback (soundfonts or proprietary sample libraries). Desktop MuseScore offers the much richer Muse Sounds. Web products (Flat, Noteflight, Soundslice) advertise "HQ" or "premium" sampled instruments but do not name their sources. The abcjs ecosystem, which most ABC/trad sites use, plays per-note soundfont files (FluidR3 or MusyngKite-derived sets from midi-js-soundfonts). Users are lukewarm on all of these for fiddle. Trad-specific learning apps lean on real recordings.

### Cited Findings
- **abcjs**: sounds come from a "sound font" with one audio file per note per instrument, combined into one buffer. The default comes from github.com/paulrosen/midi-js-soundfonts, can be overridden with `soundFontUrl` (so it can be self-hosted for offline use), and covers pitches 27–87. The docs say an internet connection is needed for the sound fonts, and loaded notes are cached. — [abcjs docs: Synthesized Sound](https://docs.abcjs.net/audio/synthesized-sound)
- abcjs 6.0 changed the default soundfont, and the old FluidR3_GM is still selectable by URL. — [abcjs on Yarn (release notes snippet)](https://classic.yarnpkg.com/en/package/abcjs)
- MusyngKite "has more quality, but also weighs more" than FluidR3 in the midi-js soundfont sets. — [@dr.pogodin/soundfont-player](https://www.npmjs.com/package/@dr.pogodin/soundfont-player)
- User opinions on FluidR3's violin (used in MuseScore's older General soundfont and in midi-js sets) are split. One violinist calls it "unparalleled in the SoundFont format". Others say it is "NOT good at all", call it a lower-quality recording, or report a sluggish attack on fast notes and out-of-tune high samples. — [MuseScore: Arianna's Violin SoundFont discussion](https://musescore.org/en/node/273954); [MuseScore: violin attack](https://musescore.org/en/node/289785); [MuseScore: FluidR3Mono B6 out of tune](https://musescore.org/en/node/85636); [MuseScore: Help us improve the sounds](https://musescore.org/en/node/269869)
- **MuseScore Studio**: the free Muse Strings library includes solo violins and is installed via Muse Hub (desktop). MuseSounds Pro is a paid subscription for professional playback in Studio. Users report that the solo violin made every note sound connected by a glissando, and an older forum report says solo violin playback had wrong rhythms and dropped notes. — [Muse Hub: Muse Strings](https://www.musehub.com/en-cm/muse-sounds/muse-strings); [MuseScore handbook: Muse Sounds](https://handbook.musescore.org/sound-and-playback/musesounds)
- I found no evidence that MuseScore.com web playback uses Muse Sounds. — [MuseScore handbook](https://handbook.musescore.org/sound-and-playback/musesounds)
- **Soundslice**: each instrument gets a default synthetic sound (violin is an example), switchable per session. A rebuilt engine (Oct 2023) stopped notes cutting off after about 3 s, gave clearer pitches, and moved some instruments to "higher-quality samples", so it is sample-based. The sample source is not disclosed. — [Soundslice help: synthetic playback](https://www.soundslice.com/help/en/player/basic/7/synthetic-playback/); [Soundslice blog: new synthetic playback engine](https://www.soundslice.com/blog/258/new-synthetic-playback-engine/)
- **Flat.io**: lists a "Violin HQ" among 90+ HQ instruments, with orchestral strings in multiple articulations. — [Flat: realistic sheet music playback](https://flat.io/realistic-sheet-music-playback); [Flat instruments](https://flat.io/instruments)
- **Noteflight**: Premium advertises 85 high-quality instruments. Whether its violin is Premium-only was not stated. — [Noteflight Premium benefits](https://support.noteflight.com/hc/en-us/articles/360020463631-Noteflight-Premium-Benefits)
- **The Session**: it offers per-tune MIDI files. One forum poster called them "the worst abc midis I've ever heard". A blog post (author unconfirmed, but it reads as The Session's maintainer) notes that MIDI playback software is hard to find and suggests phasing MIDI out. Third-party abcjs players (abc.rectanglered.com) use The Session's tune database. — [Chiff & Fipple: thesession abc??](https://forums.chiffandfipple.com/viewtopic.php?p=903288); [Audio (blog post mirror)](https://www.goodreads.com/author_blog_posts/20731572-audio); [ABC Editor (rectanglered)](https://round-lake.dustinice.workers.dev/https/abc.rectanglered.com)
- **EasyABC** (desktop) converts ABC to MIDI via abc2midi, then MIDI to WAV. — [EasyABC](https://easyabc.sourceforge.net/)

### Inferences
- The industry baseline for web notation playback is a sampled violin. Even "HQ" versions are judged adequate rather than realistic by users, which is a realistic quality target for a tutor app.
- For Irish fiddle specifically, users value phrasing and ornamentation more than timbre, which is why trad learning apps use human recordings. A self-recorded or soundfont fiddle with good attacks, a light vibrato or none, and correct cuts and rolls would already beat The Session's MIDI and default abcjs playback.
- abcjs's model (per-note files fetched from a configurable URL) shows the self-hosted, precacheable per-note sample approach works in practice on phones.

### Gaps
- I found no first-party documentation on The Session's current in-page audio (whether it uses Web Audio synthesis or abcjs). The maintainer's blog (adactio.medium.com) returned 403.
- TunePal (a tune-recognition app) and Tradschool: their playback technology was not found in this pass.
- I found no direct user-review threads on Reddit r/fiddle or r/WebAudio comparing app playback sounds; search did not surface them.
- Exact sample sources for Flat, Noteflight and Soundslice are undisclosed.
