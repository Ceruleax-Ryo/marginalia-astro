import { build, preview } from 'astro'
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'

// Exercise the actual Markdown/MDX pipeline without publishing test posts or copying local writing.
export default async function setup() {
  process.env.LOCAL_POSTS = 'false'
  process.env.BASE_PATH = '/journal/'
  process.env.SITE_URL = 'https://example.org'
  process.env.ASTRO_TELEMETRY_DISABLED = '1'
  mkdirSync('.astro', { recursive: true })
  const root = mkdtempSync(resolve('.astro/test-site-'))
  for (const path of ['package.json', 'astro.config.mjs', 'tsconfig.json', 'public', 'src']) {
    cpSync(path, join(root, path), {
      recursive: true,
      filter: (source) => basename(source) !== 'content',
    })
  }
  cpSync('tests/fixtures', join(root, 'src/content/posts'), { recursive: true })
  const cleanup = () => rmSync(root, { recursive: true, force: true, maxRetries: 3 })
  try {
    await build({ root, logLevel: 'warn' })
    const server = await preview({
      root,
      logLevel: 'warn',
      server: { host: '127.0.0.1', port: 43719 },
    })
    return async () => {
      await server.stop()
      cleanup()
    }
  } catch (error) {
    cleanup()
    throw error
  }
}
