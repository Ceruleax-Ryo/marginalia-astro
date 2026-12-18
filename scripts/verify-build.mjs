import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import config from '../astro.config.mjs'

const base = config.base.replace(/\/$/, '') + '/'
const read = (path) => readFileSync(join('dist', path), 'utf8')
const posts = JSON.parse(read('search.json'))
const sections = ['', 'contents/', 'subjects/', 'archive/', 'saved/', 'about/']
const contents = read('contents/index.html')
const feeds = config.site ? [...new Set(posts.map((post) => post.lang.split('-')[0]))].sort() : []

function checkFeeds(html) {
  const links = [...html.matchAll(/<link [^>]*type="application\/rss\+xml"[^>]*href="([^"]+)"/g)]
  assert.deepEqual(
    links.map((match) => match[1]),
    feeds.map((lang) => base + lang + '/rss.xml'),
  )
}

function checkPage(path) {
  const html = read(path + 'index.html')
  checkFeeds(html)
  assert.ok(html.includes(`data-index="${base}search.json"`), `Search URL on ${path}`)
  assert.ok(html.includes(`href="${base}favicon.svg"`), `Favicon on ${path}`)
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
  const expected = config.site ? new URL(base + path, config.site).href : undefined
  assert.equal(canonical, expected, `Canonical URL on ${path}`)
  return html
}

const missing = read('404.html')
assert.ok(missing.includes(`data-index="${base}search.json"`))
assert.ok(missing.includes(`href="${base}contents/"`))
assert.ok(!missing.includes('rel="canonical"'))
assert.deepEqual(
  [...missing.matchAll(/class="recent" href="([^"]+)"/g)].map((match) => match[1]),
  posts.slice(0, 3).map((post) => post.href),
)

for (const lang of feeds) {
  const xml = read(lang + '/rss.xml')
  const expected = posts.filter((post) => post.lang.split('-')[0] === lang)
  assert.ok(xml.includes(`<language>${expected[0].lang}</language>`))
  assert.deepEqual(
    [...xml.matchAll(/<link>([^<]+)<\/link>/g)].map((m) => m[1]),
    [base, ...expected.map((post) => post.href)].map((path) => new URL(path, config.site).href),
  )
  if (lang === feeds[0]) assert.equal(read('rss.xml'), xml)
}

const subjects = read('subjects/index.html').match(/<main\b[^>]*>(.*?)<\/main>/s)[1]
const grouped = []
for (const [, href] of subjects.matchAll(/<a href="([^"]+)"/g)) {
  assert.ok(href.startsWith(base + 'subjects/'))
  const page = checkPage(href.slice(base.length))
  const entries = [...page.matchAll(/<a [^>]*href="([^"]+)" data-id=/g)]
  assert.ok(entries.length > 0, href)
  for (const [, path] of entries) grouped.push(path)
}
assert.deepEqual(grouped.sort(), posts.map((post) => post.href).sort())

for (const path of sections) {
  const nav = checkPage(path).match(/<nav\b[^>]*>(.*?)<\/nav>/s)?.[1]
  assert.ok(nav, `Missing navigation on ${path}`)
  const anchors = nav.match(/<a\b[^>]*>/g) ?? []
  assert.deepEqual(
    anchors.map((a) => a.match(/href="([^"]*)"/)?.[1]),
    sections.map((s) => base + s),
  )
  const active = anchors.filter((a) => a.includes('aria-current="page"'))
  assert.equal(active.length, 1, `Active navigation on ${path}`)
  assert.ok(active[0].includes(`href="${base + path}"`))
}

const editions = new Map()
const languages = new Map(posts.map((post) => [post.href, post.lang]))
const alternateUrl = (path) => (config.site ? new URL(path, config.site).href : path)
const rows = contents.match(/<a\b[^>]*\bdata-id="[^"]+"[^>]*>/g) ?? []
for (const { href, lang } of posts) {
  assert.ok(href.startsWith(base) && href.endsWith('/'), href)
  const row = rows.find((tag) => tag.includes(`href="${href}"`))
  assert.ok(row, `Not in contents: ${href}`)
  const html = checkPage(href.slice(base.length))
  assert.ok(html.includes(`<html lang="${lang}"`) && html.includes(`<article lang="${lang}"`), href)
  const link = html.match(/<a class="edition"[^>]*>/)?.[0]
  assert.equal(row.includes('data-paired'), !!link, `Language badge on ${href}`)
  const tags = html.match(/<link rel="alternate" hreflang="[^"]+"[^>]*>/g) ?? []
  assert.equal(tags.length, link ? 2 : 0, `Alternate metadata on ${href}`)
  if (!link) continue
  const target = link.match(/href="([^"]+)"/)?.[1]
  const other = lang === 'en' ? 'zh-CN' : 'en'
  assert.equal(languages.get(target), other, `Translation target on ${href}`)
  assert.ok(link.includes(`hreflang="${other}"`), href)
  for (const path of [href, target]) {
    assert.ok(
      tags.some(
        (tag) =>
          tag.includes(`hreflang="${languages.get(path)}"`) &&
          tag.includes(`href="${alternateUrl(path)}"`),
      ),
      `Missing alternate ${path} on ${href}`,
    )
  }
  editions.set(href, target)
}
for (const [href, target] of editions) {
  assert.equal(editions.get(target), href, `Missing return link from ${target}`)
}
assert.ok(existsSync('dist/favicon.svg'))
console.log(`Verified ${sections.length} sections and ${posts.length} posts under ${base}`)
