import test from 'node:test'
import assert from 'node:assert/strict'
import { prepareIndex, search, excerpt } from './src/scripts/search.ts'

const entries = [
  { title: '字距', text: 'A   Proof of concept', tags: '技术 technology' },
  { title: 'Notes', text: 'proof', tags: '设计 design' },
  { title: '校样', headings: 'First Proof', tags: '设计 design' },
  { title: 'The Second Proof', tags: '设计 design' },
]
const index = prepareIndex(
  entries.map((post, i) => ({
    text: '',
    headings: '',
    number: '00' + (4 - i),
    date: '2026-12-15',
    ...post,
  })),
)
const numbers = (q) => search(index, q).matches.map((hit) => hit.number)

test('Search orders title, heading and body matches, keeping publication order for ties', () => {
  assert.deepEqual(numbers('PROOF'), ['001', '002', '004', '003'])
  assert.deepEqual(numbers('  '), ['004', '003', '002', '001'])
})

test('Search combines terms across fields and supports both date and category formats', () => {
  assert.deepEqual(numbers('design 2026.12 002'), ['002'])
  assert.deepEqual(numbers('设计 2026-12 002'), ['002'])
  assert.deepEqual(numbers('technology 字距 proof PROOF'), ['004'])
  assert.deepEqual(numbers('设计 字距'), [])
})

test('Excerpts preserve case, collapse whitespace and include late matches', () => {
  assert.equal(excerpt(index[0], ['proof']), 'A Proof of concept')
  assert.equal(excerpt(index[0], ['字距']), '')
  const [long] = prepareIndex([{ ...index[0], text: '字'.repeat(10000) + '尾注' }])
  assert.equal(excerpt(long, ['尾注']), '…' + '字'.repeat(18) + '尾注')
})
