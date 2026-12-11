# Fiddle Tutor

A web app for learning fiddle tunes. It installs like an app, works offline, and keeps all sound on your device.

- **Listen** plays a whole tune, at any speed from 50 to 100%.
- **Learn** plays a short phrase, listens to you play it back, and moves on when you are close enough. If not, it waits a second and plays the phrase again.
- **Add a tune** takes any tune in ABC notation.

## Running it

    npm install
    npm run dev                        # while making changes
    npm run build && npm run preview   # the real thing, with offline support
    npm test

To use it on a phone, put the `dist` folder on any **https** host: phones block the microphone otherwise.

## Adjusting it

- How close is close enough, and all the timings: `src/lib/config.ts`
- Built-in tunes: `src/data/tunes.ts` (traditional; settings from [thesession.org](https://thesession.org))

## Limits

It hears one note at a time, so drones and double stops may be misread, and it cannot tell whether a repeated note was bowed again.
