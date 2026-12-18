export interface SearchEntry {
  title: string
  number: string
  text: string
  href: string
  date: string
  lang: string
  headings: string
  tags: string
}

// Normalize once per index load, keeping original case for displayed excerpts.
export function prepareIndex(entries: SearchEntry[]) {
  return entries.map((entry) => {
    const text = entry.text.replace(/\s+/g, ' ')
    const dateLabel = entry.date.replaceAll('-', '.')
    return {
      ...entry,
      text,
      dateLabel,
      lowerTitle: entry.title.toLowerCase(),
      lowerText: text.toLowerCase(),
      metadata: [entry.number, entry.date, dateLabel, entry.tags].join(' ').toLowerCase(),
      headings: entry.headings.toLowerCase(),
    }
  })
}

type Index = ReturnType<typeof prepareIndex>

// A linear scan over the full index, which downloads once on first search. It
// stays quick for a personal journal into the low hundreds of posts.
export function search(index: Index, query: string) {
  const terms = [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))]
  if (!terms.length) return { terms, matches: index }
  const ranked = []
  // Require every term, preserving publication order for equal scores.
  for (const hit of index) {
    let rank = 0
    const matches = terms.every((term) => {
      if (hit.lowerTitle.includes(term)) rank += 2
      else if (hit.headings.includes(term)) rank++
      else return hit.metadata.includes(term) || hit.lowerText.includes(term)
      return true
    })
    if (matches) ranked.push({ hit, rank })
  }
  ranked.sort((a, b) => b.rank - a.rank)
  return { terms, matches: ranked.map(({ hit }) => hit) }
}

export function excerpt(hit: Index[number], terms: string[]) {
  // Offsets come from the lowercased text, so a letter that grows when
  // lowercased (İ) can shift the excerpt by a code point. The supported
  // languages, Chinese and English, have no such letters.
  for (const term of terms) {
    const at = hit.lowerText.indexOf(term)
    if (at < 0) continue
    const start = Math.max(0, at - 18)
    // Start at a word boundary so the snippet never opens mid-word. Writing
    // without spaces, such as Chinese, has no boundary to find.
    const midWord = start > 0 && !/\s/.test(hit.text[start - 1])
    const gap = midWord ? hit.text.slice(start, at).search(/\s/) : -1
    const from = gap < 0 ? start : start + gap + 1
    const end = at + term.length + 38
    return (from > 0 ? '…' : '') + hit.text.slice(from, end) + (end < hit.text.length ? '…' : '')
  }
  return ''
}
