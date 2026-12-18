import { notes, backToReference, spacing, essay, design } from '../../src/locales/zh.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { createMarkdownProcessor } from '@astrojs/markdown-remark'
import { articleMetadata } from '../../src/article-metadata.mjs'

const processor = await createMarkdownProcessor({ rehypePlugins: [articleMetadata] })
const render = (lang, source) =>
  processor.render(source, {
    fileURL: new URL('../../src/content/posts/' + lang + '/fixture.md', import.meta.url),
  })

test('index includes headings, inline text and the end of long articles', async () => {
  const { metadata } = await render(
    'zh',
    `## ${design}\n\n` + spacing.repeat(1500) + '\n\nStill **searchable** here.',
  )
  assert.equal(
    metadata.frontmatter.articleText,
    `${design} ${spacing.repeat(1500)} Still searchable here.`,
  )
  assert.equal(metadata.frontmatter.hasNotes, false)
})

test('Chinese footnotes are localized and indexed without backlink markers', async () => {
  const { code, metadata } = await render('zh', `${essay}[^a]\n\n[^a]: ${spacing}`)
  assert.equal(metadata.frontmatter.hasNotes, true)
  assert.ok(code.includes(`id="footnote-label">${notes}</h2>`))
  assert.ok(code.includes(`aria-label="${backToReference}1"`))
  assert.equal(metadata.frontmatter.articleText, `${essay} ${spacing}`)
})

test('English footnotes retain their original language', async () => {
  const { code } = await render('en', 'Proof[^a]\n\n[^a]: A note')
  assert.match(code, /id="footnote-label">Footnotes<\/h2>/)
  assert.match(code, /aria-label="Back to reference 1"/)
})
