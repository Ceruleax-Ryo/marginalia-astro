import assert from 'node:assert/strict'
import { test } from 'node:test'
import { editions, preference, resolveLanguage } from '../../src/languages.ts'

test('browser primary language and fallback are independent from post language', () => {
  for (const lang of ['zh', 'zh-CN', 'zh-Hant-TW', 'ZH-hk']) {
    assert.equal(resolveLanguage('auto', lang), 'zh')
  }
  for (const lang of ['en-US', 'ja', 'fr-FR', '', 'zhx']) {
    assert.equal(resolveLanguage('auto', lang), 'en')
  }
  assert.equal(resolveLanguage(preference('en'), 'zh'), 'en')
  assert.equal(resolveLanguage(preference('zh'), 'en'), 'zh')
  assert.equal(preference(null), 'auto')
  assert.equal(preference('invalid'), 'auto')
})

const zh = { id: 'zh/one', data: { title: 'Original' } }
const en = { id: 'en/first', data: { title: 'One', translationOf: zh.id } }

test('explicit translations link both ways while independent posts stay independent', () => {
  const pairs = editions([en, zh, { id: 'en/one', data: { title: 'Another one' } }])
  assert.equal(pairs.size, 2)
  assert.deepEqual(pairs.get(zh.id), { id: en.id, title: 'One', original: false })
  assert.deepEqual(pairs.get(en.id), { id: zh.id, title: 'Original', original: true })
})

test('draft translations and draft originals never expose links', () => {
  const draft = (post) => ({ ...post, data: { ...post.data, draft: true } })
  assert.equal(editions([draft(zh), en]).size, 0)
  assert.equal(editions([zh, draft(en)]).size, 0)
})

test('missing, ambiguous or same-language translation links fail the build', () => {
  assert.throws(() => editions([en]), /Unknown translationOf/)
  assert.throws(() => editions([zh, en, { ...en, id: 'en/other' }]), /Multiple translations/)
  assert.throws(() => editions([zh, { ...en, id: 'zh/other' }]), /other language/)
  assert.throws(
    () => editions([{ ...zh, data: { ...zh.data, translationOf: en.id } }, en]),
    /original/,
  )
})
