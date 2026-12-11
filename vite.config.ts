import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      // A new version waits until the app is next opened, so it never interrupts a practice.
      registerType: 'prompt',
      injectRegister: 'script',
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'] },
      includeManifestIcons: false,
      manifest: {
        name: 'Fiddle Tutor',
        short_name: 'Fiddle Tutor',
        description: 'Learn fiddle tunes a phrase at a time.',
        display: 'standalone',
        start_url: './',
        scope: './',
        background_color: '#eff3f0',
        theme_color: '#14624a',
        categories: ['education', 'music'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
