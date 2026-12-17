import { getCollection, type CollectionEntry } from 'astro:content'
import { url } from './site'
import { editions, type Edition } from './languages'

export type Post = CollectionEntry<'posts'> & { edition?: Edition }
export const link = (post: Post) => url(post.id + '/')
export const english = (post: Post) => post.id.startsWith('en/')

export async function published() {
  const all = await getCollection('posts')
  const pairs = editions(all)
  const entries = all.filter((p) => !p.data.draft)
  const seen = new Set<number>()
  for (const { id, data } of entries) {
    if (!/^(zh|en)\/[a-z0-9-]+$/.test(id)) throw Error('Use zh/slug or en/slug for ' + id)
    if (seen.has(data.number)) throw Error('Duplicate article number ' + data.number)
    seen.add(data.number)
  }
  return entries
    .sort((a, b) => +b.data.date - +a.data.date || b.data.number - a.data.number)
    .map((post) => ({ ...post, edition: pairs.get(post.id) }))
}
