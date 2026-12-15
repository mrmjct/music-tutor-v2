# Fiddle Tutor

A web app for learning fiddle tunes. It installs like an app, works offline once a tune is saved, and keeps all sound on your device.

- **Listen** plays a whole tune, at any speed from 50 to 100%.
- **Learn** plays a short phrase and listens to you play it back. Right first time, it moves on. If not, it loops four times without a pause for you to play along, unmarked, and then you need to get it right three times (you can change this in Settings) before it moves on.
- **Find a tune** searches [The Session](https://thesession.org), where you can hear each version and save one. It sends your search words to that site.
- **Paste ABC** takes any tune in ABC notation.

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
