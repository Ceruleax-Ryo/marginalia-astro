// Read the compiled Markdown/MDX tree once. Ignore JS expressions, imports and markup.
export function articleMetadata() {
  return (tree, file) => {
    const zh = /(?:^|[/\\])zh[/\\][^/\\]+$/.test(file.path)
    let notes = false

    function text(node) {
      if (node.type === 'text') return node.value
      const tag = node.tagName ?? node.name
      if (!node.children || tag === 'script' || tag === 'style') return ''

      const attrs = node.properties
      if (attrs?.id === 'footnote-label') {
        notes = true
        // GFM supplies an English heading hidden from visual readers.
        delete attrs.className
        if (zh) node.children = [{ type: 'text', value: '注释' }]
        return ''
      }
      if (attrs?.dataFootnoteBackref != null) {
        if (zh) {
          const number = String(attrs.ariaLabel).match(/\d+(?:-\d+)?/)?.[0] ?? ''
          attrs.ariaLabel = '返回正文引用 ' + number
        }
        return ''
      }
      if (attrs?.dataFootnoteRef != null) return ''
      const content = node.children.map(text).join('')
      return /^(p|li|h[1-6]|pre|br|td|th|blockquote)$/.test(tag) ? content + ' ' : content
    }

    const body = text(tree).replace(/\s+/gu, ' ').trim()
    Object.assign(file.data.astro.frontmatter, { articleText: body, hasNotes: notes })
  }
}
