export type Preference = 'auto' | 'zh' | 'en'

export function languageKey(base: string) {
  return base === '/' ? 'marginalia:ui' : 'marginalia:' + base + ':ui'
}

export function preference(value: string | null): Preference {
  return value === 'zh' || value === 'en' ? value : 'auto'
}

export function resolveLanguage(mode: Preference, browserLanguage: string) {
  if (mode !== 'auto') return mode
  return /^zh(?:-|$)/i.test(browserLanguage) ? 'zh' : 'en'
}

interface Entry {
  id: string
  data: { title: string; translationOf?: string; draft?: boolean }
}

export interface Edition {
  id: string
  title: string
  original: boolean
}

// Only the translation names its source. Never infer pairs from matching slugs.
export function editions(posts: Entry[]) {
  const entries = new Map(posts.map((post) => [post.id, post]))
  const links = new Map<string, Edition>()
  for (const { id, data } of posts) {
    if (data.draft || !data.translationOf) continue
    const source = entries.get(data.translationOf)
    if (!source) throw Error(`Unknown translationOf "${data.translationOf}" in ${id}`)
    if (source.data.draft) continue
    if (source.id.split('/')[0] === id.split('/')[0] || source.data.translationOf) {
      throw Error(`${id} must reference an original in the other language`)
    }
    if (links.has(source.id)) throw Error(`Multiple translations of ${source.id}`)
    links.set(id, { id: source.id, title: source.data.title, original: true })
    links.set(source.id, { id, title: data.title, original: false })
  }
  return links
}
