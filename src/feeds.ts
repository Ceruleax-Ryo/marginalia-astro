import { published, english } from './posts'
import { site, url } from './site'

let built: ReturnType<typeof collectFeeds> | undefined
export function feeds() {
  if (import.meta.env.DEV) return collectFeeds()
  return (built ??= collectFeeds())
}

async function collectFeeds() {
  const posts = await published()
  return [
    { lang: 'en', id: 'en', description: site.subtitleEn, posts: posts.filter(english) },
    {
      lang: 'zh-CN',
      id: 'zh',
      description: site.subtitle,
      posts: posts.filter((post) => !english(post)),
    },
  ]
    .filter((feed) => feed.posts.length)
    .map((feed) => ({ ...feed, label: feed.id.toUpperCase(), href: url(feed.id + '/rss.xml') }))
}
