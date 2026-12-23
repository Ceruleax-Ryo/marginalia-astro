import rss from '@astrojs/rss'
import { render } from 'astro:content'
import type { APIRoute } from 'astro'
import { feeds } from '../../feeds'
import { link, type Post } from '../../posts'
import { site, url } from '../../site'

export async function getStaticPaths() {
  // A static feed needs a public origin for its permanent links.
  if (!import.meta.env.SITE && !import.meta.env.DEV) return []
  const available = await feeds()
  const paths = available.map((feed) => ({ params: { lang: feed.id }, props: { feed } }))
  if (!available.length) return []
  return [...paths, { params: { lang: undefined }, props: { feed: available[0] } }]
}

async function summary(post: Post) {
  if (post.data.abstract) return post.data.abstract
  const { remarkPluginFrontmatter } = await render(post)
  const text = Array.from<string>(remarkPluginFrontmatter.articleText || '')
  return text.length > 240
    ? text.slice(0, 240).join('').trimEnd() + '…'
    : text.join('') || post.data.title
}

export const GET: APIRoute = async (context) => {
  const feed: Awaited<ReturnType<typeof feeds>>[number] = context.props.feed
  const home = new URL(url(), context.site ?? context.url)
  const self = new URL(context.url.pathname, home).href.replaceAll('&', '&amp;')
  return rss({
    title: site.name + ' · ' + feed.label,
    description: feed.description,
    site: home,
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData: `<language>${feed.lang}</language><atom:link href="${self}" rel="self" type="application/rss+xml" />`,
    items: await Promise.all(
      feed.posts.map(async (post) => ({
        title: post.data.title,
        link: new URL(link(post), home).href,
        pubDate: post.data.date,
        description: await summary(post),
      })),
    ),
  })
}
