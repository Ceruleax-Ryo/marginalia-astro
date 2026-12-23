import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { unified } from '@astrojs/markdown-remark'
import { defineConfig } from 'astro/config'
import { articleMetadata } from './src/article-metadata.mjs'
import mdx from '@astrojs/mdx'

// Astro reads the config before Vite loads project environment files.
for (const path of ['.env.local', '.env']) {
  if (existsSync(path)) loadEnvFile(path)
}

export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  // Preserve whitespace between adjacent inline elements in the navigation and post lists.
  compressHTML: true,
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  integrations: [mdx()],
  devToolbar: { enabled: false },
  // Skip optional prebundling when Windows restricts access to parent folders.
  vite: {
    // Retain the prefixed backdrop filter and its feature query for Safari 16.4.
    build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'] },
    plugins:
      process.platform === 'win32'
        ? [
            {
              name: 'local-build',
              configResolved(config) {
                for (const env of [config, ...Object.values(config.environments)]) {
                  env.optimizeDeps.include = []
                  env.optimizeDeps.noDiscovery = true
                }
              },
            },
          ]
        : [],
  },
  markdown: {
    processor: unified({ rehypePlugins: [articleMetadata] }),
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark-dimmed' },
      defaultColor: false,
    },
  },
})
