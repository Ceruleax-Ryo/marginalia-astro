import { design, technology, spacing } from '../../src/locales/zh.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { prepareIndex, search, excerpt } from '../../src/scripts/search.ts'

const entries = [
  { title: spacing, text: 'A   Proof of concept', tags: `${technology} technology` },
  { title: 'Notes', text: 'proof', tags: `${design} design` },
  { title: 'Galley', headings: 'First Proof', tags: `${design} design` },
  { title: 'The Second Proof', tags: `${design} design` },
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
  assert.deepEqual(numbers(`${design} 2026-12 002`), ['002'])
  assert.deepEqual(numbers(`technology ${spacing} proof PROOF`), ['004'])
  assert.deepEqual(numbers(`${design} ${spacing}`), [])
})

test('Excerpts preserve case, collapse whitespace and include late matches', () => {
  assert.equal(excerpt(index[0], ['proof']), 'A Proof of concept')
  assert.equal(excerpt(index[0], [spacing]), '')
  const [long] = prepareIndex([{ ...index[0], text: spacing[0].repeat(10000) + spacing }])
  assert.equal(excerpt(long, [spacing]), '…' + spacing[0].repeat(18) + spacing)
  const [english] = prepareIndex([
    { ...index[0], text: 'Without a paperback in sight, keep pencil close.' },
  ])
  assert.equal(excerpt(english, ['pencil']), '…in sight, keep pencil close.')
})
