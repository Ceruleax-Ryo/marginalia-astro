import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
// The exact version of @astrojs/markdown-remark is deliberate: this config and
// Astro's own Markdown pipeline must share one unified instance, or the
// articleMetadata plugin below would not run on compiled Markdown and MDX.
// After upgrading Astro, run `npm ls @astrojs/markdown-remark` and repin this
// dependency to the single version Astro resolves to.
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
  integrations: [mdx({ gfm: true, rehypePlugins: [articleMetadata] })],
  devToolbar: { enabled: false },
  // Skip optional prebundling when Windows restricts access to parent folders.
  vite: {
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
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark-dimmed' } },
  },
})
