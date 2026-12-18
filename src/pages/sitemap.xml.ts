import type { APIRoute } from 'astro'
import { published, type Post } from '../posts'
import { subjects } from '../subjects'
import { url, day } from '../site'

// A static sitemap needs a public origin for its permanent links. Without one,
// the file stays valid but lists no pages, matching the feeds' behaviour.
export const GET: APIRoute = async ({ site }) => {
  const posts = await published()
  const topics = await subjects()
  const newest = (group: Post[]) => (group[0] ? day(group[0].data.date) : undefined)
  const entries: string[] = []
  const add = (path: string, lastmod?: string) => {
    if (!site) return
    entries.push(
      '  <url><loc>' +
        new URL(url(path), site).href +
        '</loc>' +
        (lastmod ? '<lastmod>' + lastmod + '</lastmod>' : '') +
        '</url>',
    )
  }

  for (const path of ['', 'contents/', 'saved/', 'about/', 'archive/', 'subjects/']) {
    add(path, newest(posts))
  }
  for (const { slug, posts: group } of topics) {
    add('subjects/' + slug + '/', newest(group))
  }
  for (const post of posts) {
    add(post.id + '/', day(post.data.date))
  }
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      entries.join('\n') +
      '\n</urlset>\n',
    { headers: { 'Content-Type': 'application/xml' } },
  )
}
