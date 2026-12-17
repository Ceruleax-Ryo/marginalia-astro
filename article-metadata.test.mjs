import assert from 'node:assert/strict'
import test from 'node:test'
import { createMarkdownProcessor } from '@astrojs/markdown-remark'
import { articleMetadata } from './src/article-metadata.mjs'

const processor = await createMarkdownProcessor({ rehypePlugins: [articleMetadata] })
const render = (lang, source) =>
  processor.render(source, {
    fileURL: new URL('./src/content/posts/' + lang + '/fixture.md', import.meta.url),
  })

test('index includes headings, inline text and the end of long articles', async () => {
  const { metadata } = await render(
    'zh',
    '## 测量的边界\n\n' + '文字'.repeat(1500) + '\n\n末尾**仍可**检索。',
  )
  assert.match(metadata.frontmatter.articleText, /^测量的边界 .*末尾仍可检索。$/u)
  assert.equal(metadata.frontmatter.hasNotes, false)
})

test('Chinese footnotes are localized and indexed without backlink markers', async () => {
  const { code, metadata } = await render('zh', '正文[^a]\n\n[^a]: 第一条注释')
  assert.equal(metadata.frontmatter.hasNotes, true)
  assert.match(code, /id="footnote-label">注释<\/h2>/)
  assert.match(code, /aria-label="返回正文引用 1"/)
  assert.equal(metadata.frontmatter.articleText, '正文 第一条注释')
})

test('English footnotes retain their original language', async () => {
  const { code } = await render('en', 'Proof[^a]\n\n[^a]: A note')
  assert.match(code, /id="footnote-label">Footnotes<\/h2>/)
  assert.match(code, /aria-label="Back to reference 1"/)
})
