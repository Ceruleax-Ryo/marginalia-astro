import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import config from '../astro.config.mjs'

const base = config.base.replace(/\/$/, '') + '/'
const read = (path) => readFileSync(join('dist', path), 'utf8')
const posts = JSON.parse(read('search.json'))
const primary = ['contents/', 'saved/', 'about/']
const views = ['contents/', 'subjects/', 'archive/']
const sections = [...new Set(['', ...primary, ...views])]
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
  const noindex = path === 'saved/'
  assert.equal(html.includes('name="robots" content="noindex"'), noindex, `Indexing on ${path}`)
  const expected = config.site && !noindex ? new URL(base + path, config.site).href : undefined
  assert.equal(canonical, expected, `Canonical URL on ${path}`)
  if (noindex) assert.ok(!html.includes('property="og:url"'))
  if (expected) {
    assert.ok(html.includes('<meta property="og:title"'), `OG title on ${path}`)
    assert.ok(
      html.includes(`content="${new URL(base + 'og.png', config.site).href}"`),
      `OG image on ${path}`,
    )
    assert.equal(
      html.match(/<meta property="og:url" content="([^"]+)"/)?.[1],
      canonical,
      `OG URL on ${path}`,
    )
    assert.ok(html.includes('rel="sitemap"'), `Sitemap link on ${path}`)
    assert.ok(
      html.includes('name="twitter:card" content="summary_large_image"'),
      `Twitter card on ${path}`,
    )
  }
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
assert.ok(!missing.includes('property="og:'), 'No social tags on the missing page')
assert.ok(!missing.includes('rel="sitemap"'), 'No sitemap link on the missing page')

for (const lang of feeds) {
  const xml = read(lang + '/rss.xml')
  const expected = posts.filter((post) => post.lang.split('-')[0] === lang)
  assert.ok(xml.includes(`<language>${expected[0].lang}</language>`))
  assert.deepEqual(
    [...xml.matchAll(/<link>([^<]+)<\/link>/g)].map((m) => m[1]),
    [base, ...expected.map((post) => post.href)].map((path) => new URL(path, config.site).href),
  )
  const feedUrl = new URL(base + lang + '/rss.xml', config.site).href
  assert.ok(xml.includes(`<atom:link href="${feedUrl}" rel="self"`))
  if (lang === feeds[0]) {
    const rootFeed = new URL(base + 'rss.xml', config.site).href
    assert.equal(read('rss.xml'), xml.replace(feedUrl, rootFeed))
  }
}

const subjects = read('subjects/index.html').match(/<ol\b[^>]*>(.*?)<\/ol>/s)?.[1] ?? ''
const grouped = []
for (const [, href] of subjects.matchAll(/<a href="([^"]+)"/g)) {
  assert.ok(href.startsWith(base + 'subjects/'))
  const page = checkPage(href.slice(base.length))
  checkNavigation(page, href.slice(base.length))
  const entries = [...page.matchAll(/<a [^>]*href="([^"]+)" data-id=/g)]
  assert.ok(entries.length > 0, href)
  for (const [, path] of entries) grouped.push(path)
}
assert.deepEqual(grouped.sort(), posts.map((post) => post.href).sort())

function checkNavigation(html, path) {
  const menus = [...html.matchAll(/<nav\b[^>]*>(.*?)<\/nav>/gs)]
  const browsing = views.some((view) => path.startsWith(view))
  const expected = browsing ? [primary, views] : [primary]
  assert.deepEqual(
    menus.map(([, menu]) =>
      [...menu.matchAll(/<a\b[^>]*>/g)].map(([tag]) => [
        tag.match(/href="([^"]*)"/)?.[1],
        tag.match(/aria-current="([^"]*)"/)?.[1],
      ]),
    ),
    expected.map((links) =>
      links.map((link) => {
        const parent = links === primary ? browsing && link === 'contents/' : path.startsWith(link)
        return [base + link, path === link ? 'page' : parent ? 'location' : undefined]
      }),
    ),
    `Navigation on ${path}`,
  )
}
for (const path of sections) checkNavigation(checkPage(path), path)
checkNavigation(missing, '404.html')

const editions = new Map()
const languages = new Map(posts.map((post) => [post.href, post.lang]))
assert.equal(contents.includes('id="post-language"'), new Set(languages.values()).size > 1)
const topics = new Set([...contents.matchAll(/data-category="([^"]+)"/g)].map((m) => m[1]))
assert.equal(contents.includes('id="post-topic"'), topics.size > 1)
const alternateUrl = (path) => (config.site ? new URL(path, config.site).href : path)
const rows = contents.match(/<a\b[^>]*\bdata-id="[^"]+"[^>]*>/g) ?? []
for (const { href, lang } of posts) {
  assert.ok(href.startsWith(base) && href.endsWith('/'), href)
  const row = rows.find((tag) => tag.includes(`href="${href}"`))
  assert.ok(row, `Not in contents: ${href}`)
  const html = checkPage(href.slice(base.length))
  assert.ok(html.includes(`<html lang="${lang}"`) && html.includes(`<article lang="${lang}"`), href)
  if (config.site) {
    const data = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)?.[1],
    )
    assert.equal(data['@type'], 'BlogPosting')
    assert.equal(data.url, alternateUrl(href))
    assert.equal(data.inLanguage, lang)
  }
  const link = html.match(/<a class="edition"[^>]*>/)?.[0]
  assert.equal(row.includes('data-paired'), !!link, `Language badge on ${href}`)
  const tags = html.match(/<link rel="alternate" hreflang="[^"]+"[^>]*>/g) ?? []
  assert.equal(tags.length, link ? 3 : 0, `Alternate metadata on ${href}`)
  if (!link) continue
  const target = link.match(/href="([^"]+)"/)?.[1]
  const other = lang === 'en' ? 'zh-CN' : 'en'
  const fallback = alternateUrl(lang === 'en' ? href : target)
  assert.ok(tags.some((tag) => tag.includes(`hreflang="x-default" href="${fallback}"`)))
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
const robots = read('robots.txt')
assert.equal(robots.includes('Sitemap:'), !!config.site)
if (config.site) assert.ok(robots.includes(new URL(base + 'sitemap.xml', config.site).href))
const map = read('sitemap.xml')
if (config.site) {
  const absolute = (path) => new URL(path, config.site).href
  const locs = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
  const pages = [
    ...new Set([
      ...sections.filter((path) => path !== 'saved/').map((path) => absolute(base + path)),
      ...[...subjects.matchAll(/<a href="([^"]+)"/g)].map(([, href]) => absolute(href)),
      ...posts.map((post) => absolute(post.href)),
    ]),
  ].sort()
  assert.deepEqual(locs.sort(), pages, 'Sitemap entries')
  for (const post of posts)
    assert.ok(map.includes(`<lastmod>${post.date}</lastmod>`), `Sitemap date for ${post.href}`)
} else {
  assert.ok(map.includes('<urlset'), 'A valid, empty sitemap without a public origin')
}
assert.ok(existsSync('dist/favicon.svg'))
assert.ok(existsSync('dist/og.png'), 'Social preview card')
console.log(`Verified ${sections.length} sections and ${posts.length} posts under ${base}`)
