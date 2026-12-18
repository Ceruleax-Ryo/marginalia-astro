import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:43719/journal/'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  outputDir: '.astro/browser-results',
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    locale: 'en-US',
    reducedMotion: 'reduce',
  },
  globalSetup: './tests/preview.mjs',
})
