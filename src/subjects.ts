import * as zh from './locales/zh.mjs'
import { published, type Post } from './posts'
import { categoryEnglish, categoryKey, url } from './site'

const introductions = new Map([
  [
    'Design',
    [
      'How type and layout shape the way we read, from letter spacing to page turns.',
      zh.designIntro,
    ],
  ],
  ['Technology', ['Small experiments in code and interactive diagrams.', zh.technologyIntro]],
  ['Essay', ['Notes on books, marginalia, and everyday encounters.', zh.essayIntro]],
])

export async function subjects() {
  const groups = new Map<string, Post[]>()
  for (const post of await published()) {
    const key = categoryKey(post.data.category)
    const group = groups.get(key) ?? []
    group.push(post)
    groups.set(key, group)
  }

  const slugs = new Set<string>()
  return Array.from(groups, ([key, posts]) => {
    const name = categoryEnglish(key)
    const slug = subjectSlug(name)
    if (slugs.has(slug))
      throw Error(`Ambiguous subject URL for "${name}". Choose a distinct category.`)
    slugs.add(slug)
    const [description, translated] = introductions.get(name) ?? [
      `Writing on ${name}, starting with the most recent piece.`,
      zh.subjectIntro.replace('{subject}', () => key),
    ]
    return { name, key, slug, href: subjectUrl(name), posts, description, translated }
  }).sort((a, b) => a.name.localeCompare(b.name, 'en'))
}

export function subjectUrl(category: string) {
  return url('subjects/' + subjectSlug(categoryEnglish(categoryKey(category))) + '/')
}

// Keep ordinary words readable and escape punctuation in labels such as C++.
function subjectSlug(name: string) {
  const normalized = name.normalize('NFC').toLowerCase()
  const slug = normalized
    .replaceAll(' ', '-')
    .replace(/[^\p{L}\p{N}-]/gu, (char) => '_' + char.codePointAt(0)!.toString(16) + '_')
  return /^(con|prn|aux|nul|com\d|lpt\d)$/.test(slug) ? '_' + slug : slug
}
