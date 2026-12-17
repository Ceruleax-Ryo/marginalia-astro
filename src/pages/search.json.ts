import { render } from 'astro:content'
import { english, published, link } from '../posts'
import { day, serial, categoryKey, categoryEnglish } from '../site'
import type { SearchEntry } from '../scripts/search'

export async function GET() {
  const posts = await published()
  const index: SearchEntry[] = await Promise.all(
    posts.map(async (post) => {
      const { date, title, number, keywords, category, abstract } = post.data
      const { remarkPluginFrontmatter, headings } = await render(post)
      const text = remarkPluginFrontmatter.articleText
      if (typeof text !== 'string') throw Error('Missing search text for ' + post.id)
      return {
        href: link(post),
        lang: english(post) ? 'en' : 'zh-CN',
        title,
        number: serial(number),
        date: day(date),
        headings: headings
          .filter((h) => h.slug !== 'footnote-label')
          .map((h) => h.text)
          .join(' ')
          .toLowerCase(),
        tags: [keywords, category, categoryKey(category), categoryEnglish(category)]
          .join(' ')
          .toLowerCase(),
        text: [abstract, text].join(' ').trim(),
      }
    }),
  )
  return Response.json(index)
}
